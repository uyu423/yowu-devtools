import { formatDateTime } from '@/lib/format';
import { base64UrlDecode } from '@/lib/jwtUtils';

type JsonObject = Record<string, unknown>;

export interface DecodedJwt {
  header: JsonObject;
  payload: JsonObject;
  /** The parts as they are in the token */
  raw: { header: string; payload: string; signature: string };
}

/** What is wrong with a token. The view has the texts. */
export type DecodeError =
  | 'format'
  | 'header'
  | 'headerNotObject'
  | 'payload'
  | 'payloadNotObject';

type DecodeResult =
  | { jwt: DecodedJwt; error?: undefined }
  | { jwt?: undefined; error: DecodeError };

/** RFC 7519: header and claims set are JSON objects. Null if it is other JSON. */
function decodePart(text: string): JsonObject | null {
  const value: unknown = JSON.parse(base64UrlDecode(text));
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

/** Reads a token without checking its signature */
export function decodeJwt(token: string): DecodeResult {
  const parts = token.trim().split('.');
  if (parts.length !== 3) return { error: 'format' };
  const [rawHeader, rawPayload, rawSignature] = parts;

  let header: JsonObject | null;
  try {
    header = decodePart(rawHeader);
  } catch {
    return { error: 'header' };
  }
  if (!header) return { error: 'headerNotObject' };

  let payload: JsonObject | null;
  try {
    payload = decodePart(rawPayload);
  } catch {
    return { error: 'payload' };
  }
  if (!payload) return { error: 'payloadNotObject' };

  return {
    jwt: {
      header,
      payload,
      raw: { header: rawHeader, payload: rawPayload, signature: rawSignature },
    },
  };
}

/** Compares the time claims with a time in seconds */
export function checkTimes({ exp, nbf }: JsonObject, now: number) {
  // Claims can have any type. Comparisons convert them as they always did.
  const isExpired = exp !== undefined && (exp as number) <= now;
  const isNotYetValid = nbf !== undefined && (nbf as number) > now;
  // RFC 7519: not valid "on or after" the expiration time
  return { isExpired, isNotYetValid, isValid: !isExpired && !isNotYetValid };
}

/** Time of a claim in the language of the page. What is no time stays as it is. */
export function formatClaimTime(claim: unknown, locale: string): string {
  const date = new Date((claim as number) * 1000);
  return Number.isNaN(date.getTime())
    ? String(claim)
    : formatDateTime(date, locale);
}
