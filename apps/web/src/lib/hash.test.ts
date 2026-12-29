import { Blob as NodeBlob } from 'node:buffer';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calculateDigest,
  encodeDigest,
  HASH_CHUNK_SIZE,
  type HashAlgorithm,
} from './hash';

const ALGORITHMS: HashAlgorithm[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'];
const nodeName = (algorithm: HashAlgorithm) =>
  algorithm.replace('-', '').toLowerCase();
const text = (value: string) => new TextEncoder().encode(value);
const repeat = (byte: number, length: number) =>
  new Uint8Array(length).fill(byte);

// A plain array like the tool passes, not a Buffer
const random = (length: number) => Uint8Array.from(randomBytes(length));
const show = (data: Uint8Array) => Buffer.from(data).toString('hex');

// jsdom's Blob has no arrayBuffer(), so use the one from Node
const Blob = NodeBlob as unknown as typeof globalThis.Blob;
beforeEach(() => void vi.stubGlobal('Blob', Blob));

async function hex(
  algorithm: HashAlgorithm,
  data: Parameters<typeof calculateDigest>[0],
  key?: Uint8Array
) {
  return encodeDigest(await calculateDigest(data, { algorithm, key }), 'hex');
}

describe('published hash vectors', () => {
  // RFC 1321, appendix A.5
  it.each([
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      'd174ab98d277d9f5a5611c2c9f419d9f',
    ],
    ['1234567890'.repeat(8), '57edf4a22be3c955ac49da2e2107b67a'],
  ])('MD5 of "%s"', async (input, digest) => {
    expect(await hex('MD5', text(input))).toBe(digest);
  });

  // FIPS 180 examples: empty, one block, two blocks, one million times "a"
  const twoBlocks = 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq';
  const twoLongBlocks =
    'abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu';
  it.each<[HashAlgorithm, string, string]>([
    ['SHA-1', '', 'da39a3ee5e6b4b0d3255bfef95601890afd80709'],
    ['SHA-1', 'abc', 'a9993e364706816aba3e25717850c26c9cd0d89d'],
    ['SHA-1', twoBlocks, '84983e441c3bd26ebaae4aa1f95129e5e54670f1'],
    ['SHA-1', 'a'.repeat(1e6), '34aa973cd4c4daa4f61eeb2bdbad27316534016f'],
    ['SHA-256', '', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['SHA-256', 'abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['SHA-256', twoBlocks, '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'],
    ['SHA-256', 'a'.repeat(1e6), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0'],
    ['SHA-512', '', 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e'],
    ['SHA-512', 'abc', 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f'],
    ['SHA-512', twoLongBlocks, '8e959b75dae313da8cf4f72814fc143f8f7779c6eb9f7fa17299aeadb6889018501d289e4900f7e4331b99dec4b5433ac7d329eeb6dd26545e96e55b874be909'],
    ['SHA-512', 'a'.repeat(1e6), 'e718483d0ce769644e2e42c7bc15b4638e1f98b13b2044285632a803afa973ebde0ff244877ea60a4cb0432ce577c31beb009c5c2c49aa2e4eadb217ad8cc09b'],
  ])('%s of "%.20s"', async (algorithm, input, digest) => {
    expect(await hex(algorithm, text(input))).toBe(digest);
  });
});

describe('published HMAC vectors', () => {
  // RFC 2202 (MD5, SHA-1) and RFC 4231 (SHA-2): cases 1 to 3, then the key
  // that is longer than the block
  const largeKeyText = 'Test Using Larger Than Block-Size Key - Hash Key First';
  it.each<[HashAlgorithm, string, Uint8Array, Uint8Array, string]>([
    ['MD5', 'case 1', repeat(0x0b, 16), text('Hi There'), '9294727a3638bb1c13f48ef8158bfc9d'],
    ['MD5', 'case 2', text('Jefe'), text('what do ya want for nothing?'), '750c783e6ab0b503eaa86e310a5db738'],
    ['MD5', 'case 3', repeat(0xaa, 16), repeat(0xdd, 50), '56be34521d144c88dbb8c733f0e8b3f6'],
    ['MD5', 'long key', repeat(0xaa, 80), text(largeKeyText), '6b1ab7fe4bd7bf8f0b62e6ce61b9d0cd'],
    ['SHA-1', 'case 1', repeat(0x0b, 20), text('Hi There'), 'b617318655057264e28bc0b6fb378c8ef146be00'],
    ['SHA-1', 'case 2', text('Jefe'), text('what do ya want for nothing?'), 'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79'],
    ['SHA-1', 'case 3', repeat(0xaa, 20), repeat(0xdd, 50), '125d7342b9ac11cd91a39af48aa17b4f63f175d3'],
    ['SHA-1', 'long key', repeat(0xaa, 80), text(largeKeyText), 'aa4ae5e15272d00e95705637ce8a3b55ed402112'],
    ['SHA-256', 'case 1', repeat(0x0b, 20), text('Hi There'), 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7'],
    ['SHA-256', 'case 2', text('Jefe'), text('what do ya want for nothing?'), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'],
    ['SHA-256', 'case 3', repeat(0xaa, 20), repeat(0xdd, 50), '773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe'],
    ['SHA-256', 'long key', repeat(0xaa, 131), text(largeKeyText), '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54'],
    ['SHA-512', 'case 1', repeat(0x0b, 20), text('Hi There'), '87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854'],
    ['SHA-512', 'case 2', text('Jefe'), text('what do ya want for nothing?'), '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737'],
    ['SHA-512', 'case 3', repeat(0xaa, 20), repeat(0xdd, 50), 'fa73b0089d56a284efb0f0756c890be9b1b5dbdd8ee81a3655f83e33b2279d39bf3e848279a722c806b485a47e67c807b946a337bee8942674278859e13292fb'],
    ['SHA-512', 'long key', repeat(0xaa, 131), text(largeKeyText), '80b24263c7c1a3ebb71493c1dd7be8b49b46d1f41b4aeec1121b013783f8f3526b56d037e05f2598bd0fd2215d6a1e5295e64f73f63f0aec8b915a985d786598'],
  ])('%s, %s', async (algorithm, _name, key, data, mac) => {
    expect(await hex(algorithm, data, key)).toBe(mac);
  });
});

describe.each(ALGORITHMS)('%s compared with Node', (algorithm) => {
  const name = nodeName(algorithm);

  it('agrees for every length around the block and padding limits', async () => {
    for (let length = 0; length <= 260; length++) {
      const data = random(length);
      const key = random(260 - length);
      const input = `data ${show(data)} key ${show(key)}`;
      expect(await hex(algorithm, data), input).toBe(
        createHash(name).update(data).digest('hex')
      );
      expect(await hex(algorithm, data, key), input).toBe(
        createHmac(name, key).update(data).digest('hex')
      );
    }
  });

  it('agrees in every output encoding', async () => {
    for (let i = 0; i < 100; i++) {
      const data = random(randomInt(1000));
      const digest = await calculateDigest(data, { algorithm });
      for (const encoding of ['hex', 'base64', 'base64url'] as const) {
        expect(encodeDigest(digest, encoding), show(data)).toBe(
          createHash(name).update(data).digest(encoding)
        );
      }
    }
  });

  it('agrees for bytes and files around the chunk size', async () => {
    const key = random(200);
    for (const length of [
      HASH_CHUNK_SIZE - 1,
      HASH_CHUNK_SIZE,
      HASH_CHUNK_SIZE + 1,
      2 * HASH_CHUNK_SIZE + 12_345,
    ]) {
      const data = random(length);
      const digest = createHash(name).update(data).digest('hex');
      const mac = createHmac(name, key).update(data).digest('hex');
      expect(await hex(algorithm, data)).toBe(digest);
      expect(await hex(algorithm, new Blob([data]))).toBe(digest);
      expect(await hex(algorithm, data, key)).toBe(mac);
      expect(await hex(algorithm, new Blob([data]), key)).toBe(mac);
    }
  });

  it('hashes an empty file', async () => {
    expect(await hex(algorithm, new Blob([]))).toBe(
      createHash(name).digest('hex')
    );
  });
});

describe('large input', () => {
  it('reads a file in chunks and never as a whole', async () => {
    const file = new Blob([new Uint8Array(3 * HASH_CHUNK_SIZE + 1)]);
    const whole = vi.spyOn(file, 'arrayBuffer');
    const slice = vi.spyOn(file, 'slice');
    await calculateDigest(file, { algorithm: 'SHA-256' });
    expect(whole).not.toHaveBeenCalled();
    expect(slice.mock.results.map(({ value }) => value.size)).toEqual([
      HASH_CHUNK_SIZE,
      HASH_CHUNK_SIZE,
      HASH_CHUNK_SIZE,
      1,
    ]);
  });

  const inputs: [
    string,
    (data: Uint8Array<ArrayBuffer>) => Uint8Array | globalThis.Blob,
  ][] = [
    ['bytes', (data) => data],
    ['a file', (data) => new Blob([data])],
  ];

  it.each(inputs)('lets timers run while hashing %s', async (_name, wrap) => {
    let ticks = 0;
    const timer = setInterval(() => ticks++, 1);
    await calculateDigest(wrap(new Uint8Array(20 * HASH_CHUNK_SIZE)), {
      algorithm: 'SHA-256',
    });
    clearInterval(timer);
    expect(ticks).toBeGreaterThan(5);
  });

  it.each(inputs)('stops hashing %s once aborted', async (_name, wrap) => {
    const controller = new AbortController();
    const digest = calculateDigest(wrap(new Uint8Array(3 * HASH_CHUNK_SIZE)), {
      algorithm: 'SHA-256',
      signal: controller.signal,
    });
    controller.abort();
    await expect(digest).rejects.toMatchObject({ name: 'AbortError' });
  });
});
