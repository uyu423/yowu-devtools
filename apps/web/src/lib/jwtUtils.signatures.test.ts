/// <reference types="node" />
import {
  constants,
  createPublicKey,
  generateKeyPairSync,
  sign,
  type JsonWebKey,
  type KeyObject,
} from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyJwtSignature } from './jwtUtils';

const PAYLOAD = Buffer.from('{"sub":"요우"}').toString('base64url');
const toPem = (key: KeyObject) =>
  key.export({ type: 'spki', format: 'pem' }).toString();

const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const ec = {
  ES256: generateKeyPairSync('ec', { namedCurve: 'P-256' }),
  ES384: generateKeyPairSync('ec', { namedCurve: 'P-384' }),
  ES512: generateKeyPairSync('ec', { namedCurve: 'P-521' }),
};

/** Signs with Node crypto, following RFC 7518 sections 3.3 to 3.5 */
function createToken(alg: string) {
  const header = Buffer.from(JSON.stringify({ alg })).toString('base64url');
  const message = `${header}.${PAYLOAD}`;
  const bits = alg.slice(2);
  const pair = alg.startsWith('ES') ? ec[alg as keyof typeof ec] : rsa;
  const signature = sign(`sha${bits}`, Buffer.from(message), {
    key: pair.privateKey,
    ...(alg.startsWith('ES') && { dsaEncoding: 'ieee-p1363' as const }),
    ...(alg.startsWith('PS') && {
      padding: constants.RSA_PKCS1_PSS_PADDING,
      saltLength: Number(bits) / 8,
    }),
  });
  return { header, message, signature, key: toPem(pair.publicKey) };
}

const families = ['RS', 'PS', 'ES'];
const algorithms = families.flatMap((family) =>
  [256, 384, 512].map((bits) => `${family}${bits}`)
);

describe.each(algorithms)('verifyJwtSignature with %s', (alg) => {
  const { header, message, signature, key } = createToken(alg);
  const verify = (text: string, bytes: Buffer = signature, publicKey = key) =>
    verifyJwtSignature(`${text}.${bytes.toString('base64url')}`, publicKey, alg);

  it('accepts a valid token, with and without PEM markers', async () => {
    expect(await verify(message)).toBe(true);
    const bare = key.replace(/-----.*-----/g, '');
    expect(await verify(message, signature, bare)).toBe(true);
  });

  it('rejects a changed payload', async () => {
    const payload = Buffer.from('{"sub":"admin"}').toString('base64url');
    expect(await verify(`${header}.${payload}`)).toBe(false);
  });

  it('rejects a changed signature', async () => {
    const changed = Buffer.from(signature);
    changed[changed.length - 1] ^= 1;
    expect(await verify(message, changed)).toBe(false);
  });
});

it.each([
  ['RS256', 'PS256'],
  ['PS512', 'RS512'],
])('rejects a %s token whose signature is made with %s', async (alg, other) => {
  const { message, signature, key } = createToken(other);
  const token = `${message}.${signature.toString('base64url')}`;
  expect(await verifyJwtSignature(token, key, other)).toBe(true);
  expect(await verifyJwtSignature(token, key, alg)).toBe(false);
});

it('keeps leading zeros in both halves of an ECDSA signature', async () => {
  // About one signature in 128 has a half that starts with a zero byte
  const { message, key } = createToken('ES256');
  const seen = new Set<number>();
  for (let i = 0; i < 20_000 && seen.size < 2; i++) {
    const text = `${message}${i}`;
    const signature = sign('sha256', Buffer.from(text), {
      key: ec.ES256.privateKey,
      dsaEncoding: 'ieee-p1363',
    });
    for (const start of [0, 32]) {
      if (signature[start] !== 0 || seen.has(start)) continue;
      seen.add(start);
      const token = `${text}.${signature.toString('base64url')}`;
      expect(await verifyJwtSignature(token, key, 'ES256')).toBe(true);
    }
  }
  expect(seen.size).toBe(2);
});

/** RFC 7515, appendices A.2, A.3 and A.4 */
const RFC_7515: [string, JsonWebKey, string][] = [
  [
    'RS256',
    {
      kty: 'RSA',
      n: [
        'ofgWCuLjybRlzo0tZWJjNiuSfb4p4fAkd_wWJcyQoTbji9k0l8W26mPddxHmfHQp',
        '-Vaw-4qPCJrcS2mJPMEzP1Pt0Bm4d4QlL-yRT-SFd2lZS-pCgNMsD1W_YpRPEwOW',
        'vG6b32690r2jZ47soMZo9wGzjb_7OMg0LOL-bSf63kpaSHSXndS5z5rexMdbBYUs',
        'LA9e-KXBdQOS-UTo7WTBEMa2R2CapHg665xsmtdVMTBQY4uDZlxvb3qCo5ZwKh9k',
        'G4LT6_I5IhlJH7aGhyxXFvUK-DWNmoudF8NAco9_h9iaGNj8q2ethFkMLs91kzk2',
        'PAcDTW9gb54h4FRWyuXpoQ',
      ].join(''),
      e: 'AQAB',
    },
    [
      'eyJhbGciOiJSUzI1NiJ9',
      [
        'eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFt',
        'cGxlLmNvbS9pc19yb290Ijp0cnVlfQ',
      ].join(''),
      [
        'cC4hiUPoj9Eetdgtv3hF80EGrhuB__dzERat0XF9g2VtQgr9PJbu3XOiZj5RZmh7',
        'AAuHIm4Bh-0Qc_lF5YKt_O8W2Fp5jujGbds9uJdbF9CUAr7t1dnZcAcQjbKBYNX4',
        'BAynRFdiuB--f_nZLgrnbyTyWzO75vRK5h6xBArLIARNPvkSjtQBMHlb1L07Qe7K',
        '0GarZRmB_eSN9383LcOLn6_dO--xi12jzDwusC-eOkHWEsqtFZESc6BfI7noOPqv',
        'hJ1phCnvWh6IeYI2w9QOYEUipUTI8np6LbgGY9Fs98rqVt5AXLIhWkWywlVmtVrB',
        'p0igcN_IoypGlUPQGe77Rw',
      ].join(''),
    ].join('.'),
  ],
  [
    'ES256',
    {
      kty: 'EC',
      crv: 'P-256',
      x: 'f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU',
      y: 'x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0',
    },
    [
      'eyJhbGciOiJFUzI1NiJ9',
      [
        'eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFt',
        'cGxlLmNvbS9pc19yb290Ijp0cnVlfQ',
      ].join(''),
      [
        'DtEhU3ljbEg8L38VWAfUAqOyKAM6-Xx-F4GawxaepmXFCgfTjDxw5djxLa8ISlSA',
        'pmWQxfKTUJqPP3-Kg6NU1Q',
      ].join(''),
    ].join('.'),
  ],
  [
    'ES512',
    {
      kty: 'EC',
      crv: 'P-521',
      x: [
        'AekpBQ8ST8a8VcfVOTNl353vSrDCLLJXmPk06wTjxrrjcBpXp5EOnYG_NjFZ6OvL',
        'FV1jSfS9tsz4qUxcWceqwQGk',
      ].join(''),
      y: [
        'ADSmRA43Z1DSNx_RvcLI87cdL07l6jQyyBXMoxVg_l2Th-x3S1WDhjDly79ajL4K',
        'kd0AZMaZmh9ubmf63e3kyMj2',
      ].join(''),
    },
    [
      'eyJhbGciOiJFUzUxMiJ9',
      'UGF5bG9hZA',
      [
        'AdwMgeerwtHoh-l192l60hp9wAHZFVJbLfD_UxMi70cwnZOYaRI1bKPWROc-mZZq',
        'wqT2SI-KGDKB34XO0aw_7XdtAG8GaSwFKdCAPZgoXD2YBJZCPEX3xKpRwcdOO8Kp',
        'EHwJjyqOgzDO7iKvU8vcnwNrmxYbSW9ERBXukOXolLzeO_Jn',
      ].join(''),
    ].join('.'),
  ],
];

it.each(RFC_7515)('accepts the %s example of RFC 7515', async (alg, jwk, token) => {
  const key = toPem(createPublicKey({ key: jwk, format: 'jwk' }));
  expect(await verifyJwtSignature(token, key, alg)).toBe(true);
  const [header, payload, signature] = token.split('.');
  expect(
    await verifyJwtSignature(`${header}.${payload}A.${signature}`, key, alg)
  ).toBe(false);
});

it('never treats an unknown size as a known algorithm', async () => {
  const { message, signature, key } = createToken('RS512');
  const token = `${message}.${signature.toString('base64url')}`;
  await expect(verifyJwtSignature(token, key, 'RS999')).rejects.toThrow(
    'Unsupported algorithm: RS999'
  );
});
