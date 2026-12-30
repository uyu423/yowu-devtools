import { base64ToBytes } from '@/lib/base64';
import { encodeDigest } from '@/lib/hash';
import type { KeyEncoding } from './state';

/** What is wrong with a key. The view has the texts. */
export type KeyError = 'invalidHexKey' | 'oddHexKey' | 'invalidBase64Key';

type DecodedKey =
  | { bytes: Uint8Array; error?: undefined }
  | { bytes?: undefined; error: KeyError };

/** A blank hex or Base64 key has no bytes, but a space is a valid text key */
export const isKeyMissing = (key: string, encoding: KeyEncoding) =>
  (encoding === 'raw' ? key : key.trim()) === '';

export function decodeKey(key: string, encoding: KeyEncoding): DecodedKey {
  if (encoding === 'hex') {
    const hex = key.trim();
    if (!/^[0-9a-f]*$/i.test(hex)) return { error: 'invalidHexKey' };
    if (hex.length % 2 !== 0) return { error: 'oddHexKey' };
    const bytes = Uint8Array.from({ length: hex.length / 2 }, (_, index) =>
      parseInt(hex.slice(index * 2, index * 2 + 2), 16)
    );
    return { bytes };
  }
  if (encoding === 'base64') {
    try {
      return { bytes: base64ToBytes(key) };
    } catch {
      return { error: 'invalidBase64Key' };
    }
  }
  return { bytes: new TextEncoder().encode(key) };
}

/** 256 random bits in hex. Unlike crypto.subtle, this also works without HTTPS. */
export const createRandomKey = () =>
  encodeDigest(crypto.getRandomValues(new Uint8Array(32)), 'hex');
