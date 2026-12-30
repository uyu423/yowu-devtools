import { base64ToBytes, bytesToBase64 } from '@/lib/base64';
import type { Base64State } from './state';

export interface Base64Conversion {
  result: string;
  error: string | null;
  /** The decoded bytes are no UTF-8 text */
  lossy: boolean;
}

function toUrlSafe(value: string) {
  return value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromUrlSafe(value: string) {
  // Whitespace must not count towards the length that decides the padding
  let normalized = value.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }
  return normalized;
}

function decodeBase64(value: string) {
  const bytes = base64ToBytes(value);
  try {
    return { result: new TextDecoder('utf-8', { fatal: true }).decode(bytes), lossy: false };
  } catch {
    // Not UTF-8: bytes that cannot be read become U+FFFD
    return { result: new TextDecoder().decode(bytes), lossy: true };
  }
}

export function convertBase64({ input, mode, urlSafe }: Base64State): Base64Conversion {
  if (!input) {
    return { result: '', error: null, lossy: false };
  }
  try {
    if (mode === 'encode') {
      const encoded = bytesToBase64(new TextEncoder().encode(input));
      return { result: urlSafe ? toUrlSafe(encoded) : encoded, error: null, lossy: false };
    }
    return { ...decodeBase64(urlSafe ? fromUrlSafe(input) : input), error: null };
  } catch (error) {
    return { result: '', error: (error as Error).message, lossy: false };
  }
}
