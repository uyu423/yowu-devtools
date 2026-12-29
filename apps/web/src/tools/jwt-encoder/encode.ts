import { hmac } from '@noble/hashes/hmac.js';
import { sha256, sha384, sha512 } from '@noble/hashes/sha2.js';
import { encodeDigest } from '@/lib/hash';
import { base64UrlEncode } from '@/lib/jwtUtils';
import type { JwtEncoderState } from './state';

/** RFC 7518 section 3.2 */
const HMAC_HASHES = { HS256: sha256, HS384: sha384, HS512: sha512 };

const isHmac = (algorithm: string): algorithm is keyof typeof HMAC_HASHES =>
  Object.hasOwn(HMAC_HASHES, algorithm);

/** What is wrong with the input. The view has the texts. */
export type EncodeError = 'header' | 'payload' | 'algorithm' | 'secretKey';

interface EncodeResult {
  /** The one that signs the token, also if it is not supported */
  algorithm: string;
  isSupported: boolean;
  needsKey: boolean;
  token: string | null;
  error: EncodeError | null;
}

function parseHeader(json: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(json);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Without line breaks and spaces, or null if it is no JSON */
function compact(json: string): string | null {
  try {
    return JSON.stringify(JSON.parse(json));
  } catch {
    return null;
  }
}

/**
 * Makes the token at once, not with the asynchronous Web Crypto API: the page never
 * shows a token of an earlier input. It also works without HTTPS.
 */
export function encodeJwt({
  headerJson,
  payloadJson,
  algorithm: selected,
  secretKey,
}: JwtEncoderState): EncodeResult {
  const header = parseHeader(headerJson);
  // The header decides how the token is signed, so the form follows it.
  // Without "alg" in the header, the selected algorithm applies.
  const algorithm = header?.alg === undefined ? selected : String(header.alg);
  const needsKey = isHmac(algorithm);
  const isSupported = needsKey || algorithm === 'none';
  const fail = (error: EncodeError): EncodeResult => ({
    algorithm,
    isSupported,
    needsKey,
    token: null,
    error,
  });

  if (!header) return fail('header');
  const payload = compact(payloadJson);
  if (payload === null) return fail('payload');
  if (!isSupported) return fail('algorithm');
  if (needsKey && !secretKey) return fail('secretKey');

  const message = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(payload)}`;
  let signature = '';
  if (needsKey) {
    const toBytes = (text: string) => new TextEncoder().encode(text);
    signature = encodeDigest(
      hmac(HMAC_HASHES[algorithm], toBytes(secretKey), toBytes(message)),
      'base64url'
    );
  }
  return {
    algorithm,
    isSupported,
    needsKey,
    token: `${message}.${signature}`,
    error: null,
  };
}

/** Selects an algorithm and writes it into the header, unless that is no JSON object */
export function selectAlgorithm(
  headerJson: string,
  algorithm: JwtEncoderState['algorithm']
): Partial<JwtEncoderState> {
  const header = parseHeader(headerJson);
  return header
    ? {
        algorithm,
        headerJson: JSON.stringify({ ...header, alg: algorithm }, null, 2),
      }
    : { algorithm };
}
