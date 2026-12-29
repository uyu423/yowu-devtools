/** The request that a test repeats, built from the form */

import type { KeyValueItem } from '@/lib/http/editableRequest';
import { HARD_LIMITS } from './limits';
import type { ApiBurstTestState, BurstHttpMethod } from './types';

export const METHODS: readonly BurstHttpMethod[] = [
  'GET',
  'POST',
  'PUT',
  'DELETE',
  'HEAD',
  'OPTIONS',
];

export const canHaveBody = (method: BurstHttpMethod): boolean =>
  method !== 'GET' && method !== 'HEAD';

/** Rows that are sent */
export const getRowsInUse = (rows: KeyValueItem[]): KeyValueItem[] =>
  rows.filter((row) => row.enabled && row.key);

/** Undefined if the request has none */
export const getBodyText = ({
  method,
  body,
}: Pick<ApiBurstTestState, 'method' | 'body'>): string | undefined =>
  canHaveBody(method) && body.text.trim() ? body.text : undefined;

/** Whether the body that would be sent is above the limit */
export function isBodyTooLarge(
  request: Pick<ApiBurstTestState, 'method' | 'body'>
): boolean {
  const text = getBodyText(request) ?? '';
  // One UTF-16 unit becomes 1 to 3 bytes, so most texts need no encoding
  if (text.length > HARD_LIMITS.MAX_BODY_SIZE) return true;
  if (text.length * 3 <= HARD_LIMITS.MAX_BODY_SIZE) return false;
  return new TextEncoder().encode(text).length > HARD_LIMITS.MAX_BODY_SIZE;
}

/**
 * Whether the text is a complete web address. `fetch` would complete any other one
 * with the address of this site, and the test would hit the wrong server.
 */
export function isWebAddress(url: string): boolean {
  if (!/^\s*https?:\/\//i.test(url)) return false;
  // Safari 16.4 and Chrome 111 have no URL.canParse
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/** Type that the format of the body stands for, unless a header names another one */
export const getImpliedContentType = (
  mode: ApiBurstTestState['body']['mode']
): string | undefined => {
  switch (mode) {
    case 'json':
      return 'application/json';
    case 'form':
      return 'application/x-www-form-urlencoded';
    default:
      return undefined;
  }
};

export function buildHeaders(state: ApiBurstTestState): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const { key, value } of getRowsInUse(state.headers)) {
    headers[key] = value;
  }
  const impliedType =
    getBodyText(state) !== undefined && getImpliedContentType(state.body.mode);
  if (impliedType) {
    // Names are case-insensitive; a second spelling would send both values
    const name =
      Object.keys(headers).find((key) => key.toLowerCase() === 'content-type') ??
      'Content-Type';
    headers[name] ||= impliedType;
  }
  return headers;
}

/** Appends percent-encoded parameters to the query, before any fragment */
export function appendQueryParams(
  url: string,
  params: Pick<KeyValueItem, 'key' | 'value'>[]
): string {
  if (params.length === 0) return url;
  const [, base, fragment] = /^([^#]*)(.*)$/s.exec(url)!;
  const query = params
    .map(
      ({ key, value }) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
    )
    .join('&');
  return base + (base.includes('?') ? '&' : '?') + query + fragment;
}

export function buildUrl({ url, params }: ApiBurstTestState): string {
  const used = getRowsInUse(params);
  if (used.length === 0) return url;
  try {
    const parsed = new URL(url);
    for (const { key, value } of used) parsed.searchParams.append(key, value);
    return parsed.toString();
  } catch {
    return appendQueryParams(url, used);
  }
}
