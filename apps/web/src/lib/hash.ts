import { hmac } from '@noble/hashes/hmac.js';
import { md5, sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { bytesToBase64 } from './base64';

const HASHES = {
  MD5: md5,
  'SHA-1': sha1,
  'SHA-256': sha256,
  'SHA-512': sha512,
};

export type HashAlgorithm = keyof typeof HASHES;
export type DigestEncoding = 'hex' | 'base64' | 'base64url';

/** Small enough that hashing one chunk does not hold up the page */
export const HASH_CHUNK_SIZE = 1024 * 1024;

interface DigestOptions {
  algorithm: HashAlgorithm;
  /** Calculates an HMAC when present */
  key?: Uint8Array;
}

function createHasher({ algorithm, key }: DigestOptions) {
  const hash = HASHES[algorithm];
  return key ? hmac.create(hash, key) : hash.create();
}

/** Hashes a few bytes at once; use calculateDigest for anything large */
export function digestBytes(
  data: Uint8Array,
  options: DigestOptions
): Uint8Array {
  return createHasher(options).update(data).digest();
}

/**
 * Lets the page handle input and paint. Browsers slow setTimeout down to once
 * a second in background tabs, but not messages.
 */
function nextTask() {
  return new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

/**
 * Hashes bytes or a file. Only one chunk of a file is in memory at a time, and
 * the page can respond between chunks. Rejects once the signal is aborted.
 */
export async function calculateDigest(
  data: Uint8Array | Blob,
  { signal, ...options }: DigestOptions & { signal?: AbortSignal }
): Promise<Uint8Array> {
  const hasher = createHasher(options);
  const size = data instanceof Blob ? data.size : data.length;

  for (let start = 0; start < size; start += HASH_CHUNK_SIZE) {
    const end = start + HASH_CHUNK_SIZE;
    if (start > 0) await nextTask();
    const chunk =
      data instanceof Blob
        ? new Uint8Array(await data.slice(start, end).arrayBuffer())
        : data.subarray(start, end);
    signal?.throwIfAborted();
    hasher.update(chunk);
  }
  return hasher.digest();
}

export function encodeDigest(
  digest: Uint8Array,
  encoding: DigestEncoding
): string {
  if (encoding === 'hex') return bytesToHex(digest);
  const base64 = bytesToBase64(digest);
  return encoding === 'base64'
    ? base64
    : base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
