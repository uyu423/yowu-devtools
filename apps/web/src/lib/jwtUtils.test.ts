import { describe, expect, it } from 'vitest';
import {
  base64UrlDecode,
  base64UrlDecodeToBytes,
  base64UrlEncode,
  verifyJwtSignature,
} from './jwtUtils';

const toBase64 = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
const encode = (value: string | Uint8Array) =>
  toBase64(typeof value === 'string' ? new TextEncoder().encode(value) : value)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const unsigned = (alg: string) =>
  `${encode(JSON.stringify({ alg, typ: 'JWT' }))}.${encode('{"sub":"요우"}')}`;

describe('base64url', () => {
  // Vectors from RFC 4648 section 10, without padding
  it.each([
    ['', ''],
    ['f', 'Zg'],
    ['fo', 'Zm8'],
    ['foo', 'Zm9v'],
    ['foobar', 'Zm9vYmFy'],
    ['한글 🙂', '7ZWc6riAIPCfmYI'],
  ])('converts %j to %j and back', (text, encoded) => {
    expect(base64UrlEncode(text)).toBe(encoded);
    expect(base64UrlDecode(encoded)).toBe(text);
  });

  it('uses the URL-safe alphabet', () => {
    expect(base64UrlEncode('~~~???')).toBe('fn5-Pz8_');
    expect(base64UrlDecode('fn5-Pz8_')).toBe('~~~???');
  });

  it('decodes to raw bytes', () => {
    expect(Array.from(base64UrlDecodeToBytes('-_8A'))).toEqual([251, 255, 0]);
    expect(Array.from(base64UrlDecodeToBytes('_w'))).toEqual([255]);
  });

  it('rejects characters outside the alphabet', () => {
    expect(() => base64UrlDecode('a*b!')).toThrow();
    expect(() => base64UrlDecodeToBytes('a*b!')).toThrow();
  });
});

describe('verifyJwtSignature with HMAC', () => {
  it('accepts the jwt.io example token', async () => {
    const token = [
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
      'eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ',
      'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    ].join('.');
    const verify = (key: string) => verifyJwtSignature(token, key, 'HS256');
    expect(await verify('your-256-bit-secret')).toBe(true);
    expect(await verify('your-256-bit-secre')).toBe(false);
  });

  it.each([
    ['HS256', 'SHA-256'],
    ['HS384', 'SHA-384'],
    ['HS512', 'SHA-512'],
  ])('checks key and content of an %s token', async (alg, hash) => {
    const message = unsigned(alg);
    const bytes = (text: string) => new TextEncoder().encode(text);
    const secret = await crypto.subtle.importKey(
      'raw',
      bytes('비밀 key'),
      { name: 'HMAC', hash },
      false,
      ['sign']
    );
    const signature = encode(
      new Uint8Array(await crypto.subtle.sign('HMAC', secret, bytes(message)))
    );
    const verify = (token: string, key = '비밀 key') =>
      verifyJwtSignature(token, key, alg);

    expect(await verify(`${message}.${signature}`)).toBe(true);
    expect(await verify(`${message}.${signature}`, 'other key')).toBe(false);
    expect(await verify(`${message}x.${signature}`)).toBe(false);
    expect(await verify(`${message}.`)).toBe(false);
  });
});

describe('verifyJwtSignature with public keys', () => {
  async function createPem(
    algorithm: RsaHashedKeyGenParams | EcKeyGenParams
  ): Promise<string> {
    const { publicKey } = await crypto.subtle.generateKey(algorithm, true, [
      'sign',
      'verify',
    ]);
    const spki = await crypto.subtle.exportKey('spki', publicKey);
    const lines = toBase64(new Uint8Array(spki)).replace(/.{64}/g, '$&\n');
    return `-----BEGIN PUBLIC KEY-----\n${lines}\n-----END PUBLIC KEY-----\n`;
  }
  const createRsaPem = () =>
    createPem({
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    });
  const withoutMarkers = (text: string) => text.replace(/-----.*-----/g, '');

  it.each(['RS256', 'RS384', 'RS512'])('rejects a forged %s token', async (alg) => {
    const token = `${unsigned(alg)}.${encode(new Uint8Array(256).fill(7))}`;
    const key = await createRsaPem();
    expect(await verifyJwtSignature(token, key, alg)).toBe(false);
    expect(await verifyJwtSignature(token, withoutMarkers(key), alg)).toBe(
      false
    );
  });

  it.each([
    ['ES256', 'P-256', 32],
    ['ES384', 'P-384', 48],
    ['ES512', 'P-521', 66],
  ])('rejects a forged %s token', async (alg, namedCurve, size) => {
    const key = await createPem({ name: 'ECDSA', namedCurve });
    const verify = (signature: Uint8Array, publicKey = key) =>
      verifyJwtSignature(`${unsigned(alg)}.${encode(signature)}`, publicKey, alg);

    const low = new Uint8Array(size * 2).fill(1);
    // Leading zeros followed by a high bit in both halves
    const padded = new Uint8Array(size * 2).fill(0x90);
    padded.fill(0, 0, 2).fill(0, size, size + 2);
    expect(await verify(low)).toBe(false);
    expect(await verify(padded, withoutMarkers(key))).toBe(false);
    await expect(verify(low.slice(1))).rejects.toThrow(
      `Expected ${size * 2} bytes`
    );
  });

  it.each(['RS256', 'ES256'])('fails for an unusable %s key', async (alg) => {
    const token = `${unsigned(alg)}.${encode(new Uint8Array(64))}`;
    await expect(verifyJwtSignature(token, 'AAAA', alg)).rejects.toThrow();
  });

  it('fails when the key belongs to another algorithm', async () => {
    const token = `${unsigned('ES256')}.${encode(new Uint8Array(64))}`;
    const key = await createRsaPem();
    await expect(verifyJwtSignature(token, key, 'ES256')).rejects.toThrow();
  });
});

describe('verifyJwtSignature input checks', () => {
  it.each(['', 'a.b', 'a.b.c.d'])('rejects %j as a token', async (token) => {
    await expect(verifyJwtSignature(token, 'k', 'HS256')).rejects.toThrow(
      'Invalid JWT format'
    );
  });

  it('never accepts an unsupported algorithm', async () => {
    await expect(
      verifyJwtSignature(`${unsigned('none')}.`, '', 'none')
    ).rejects.toThrow('Unsupported algorithm: none');
  });
});
