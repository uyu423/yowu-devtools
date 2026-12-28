/**
 * JSON helpers that keep integers beyond Number.MAX_SAFE_INTEGER exact.
 *
 * Such integers become BigInt. BigInt cannot be stored with JSON.stringify, so the exact
 * value is read from the response text when needed instead of being kept in the tool state.
 */

import type { ResponseSide } from '../types';

/**
 * Integer written by a JSON number, or null if it has a fraction.
 * Exponents above 99 are left out: such numbers are not identifiers and would only
 * be displayed as hundreds of digits.
 */
const toExactInteger = (source: string): bigint | null => {
  const match = /^(-?\d+)(?:\.(\d+))?(?:e([+-]?\d{1,2}))?$/i.exec(source);
  if (!match) return null;
  const [, integer, fraction = '', exponent = '0'] = match;
  const digits = BigInt(integer + fraction);
  const shift = Number(exponent) - fraction.length;
  if (shift >= 0) return digits * 10n ** BigInt(shift);
  const divisor = 10n ** BigInt(-shift);
  return digits % divisor === 0n ? digits / divisor : null;
};

/** The third argument is missing in browsers without source text access; numbers stay rounded there. */
const exactIntegerReviver = (
  _key: string,
  value: unknown,
  context?: { source?: string }
): unknown =>
  typeof value === 'number' && Math.abs(value) > Number.MAX_SAFE_INTEGER && context?.source
    ? (toExactInteger(context.source) ?? value)
    : value;

export const parseJson = (text: string): unknown => JSON.parse(text, exactIntegerReviver);

export const stringifyJson = (value: unknown, indent?: number): string => {
  const { rawJSON } = JSON as { rawJSON?: (text: string) => unknown };
  return JSON.stringify(
    value,
    (_key, item) =>
      typeof item === 'bigint' ? (rawJSON?.(item.toString()) ?? Number(item)) : item,
    indent
  );
};

/** Exact JSON value of a response, or undefined if its body is not JSON. */
export const getResponseJson = (
  response: Pick<ResponseSide, 'rawBody' | 'parsedJson'> | null
): unknown =>
  response?.parsedJson === undefined || response.rawBody === null
    ? response?.parsedJson
    : parseJson(response.rawBody);
