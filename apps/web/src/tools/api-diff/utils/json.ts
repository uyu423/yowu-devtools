/**
 * JSON helpers that keep numbers exact which JavaScript would round.
 *
 * Integers beyond Number.MAX_SAFE_INTEGER become BigInt, other numbers ExactNumber. Neither
 * can be stored with JSON.stringify, so the exact value is read from the response text when
 * needed instead of being kept in the tool state.
 */

import {
  createNumberPrefix,
  normalizeNumber,
  parseExactJson,
  unmarkNumbers,
} from '@/tools/json/formatJson';
import type { ResponseSide } from '../types';

/** A number that JavaScript cannot store, such as 0.1234567890123456789 or 1e400 */
export class ExactNumber {
  /** As written in the document */
  readonly source: string;

  constructor(source: string) {
    this.source = source;
  }

  toString() {
    return this.source;
  }

  equals(other: unknown): boolean {
    return (
      other instanceof ExactNumber &&
      this.source.startsWith('-') === other.source.startsWith('-') &&
      normalizeNumber(this.source) === normalizeNumber(other.source)
    );
  }
}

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

/** For a number that JavaScript would change */
const toExactValue = (source: string): unknown => {
  // -0 is the same value as 0
  if (normalizeNumber(source) === '0') return 0;
  return toExactInteger(source) ?? new ExactNumber(source);
};

export const parseJson = (text: string): unknown => {
  const { data, exactNumberPrefix: prefix } = parseExactJson(text);
  const convert = (value: unknown): unknown => {
    if (typeof value === 'number') {
      return Math.abs(value) > Number.MAX_SAFE_INTEGER
        ? (toExactInteger(String(value)) ?? value)
        : value;
    }
    if (typeof value === 'string') {
      return prefix && value.startsWith(prefix) ? toExactValue(value.slice(prefix.length)) : value;
    }
    if (Array.isArray(value)) return value.map(convert);
    if (value === null || typeof value !== 'object') return value;
    // Unlike assignment, fromEntries keeps a key named "__proto__"
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, convert(item)]));
  };
  return convert(data);
};

export const stringifyJson = (value: unknown, indent?: number): string => {
  const prefix = createNumberPrefix();
  const json = JSON.stringify(
    value,
    (_key, item) =>
      typeof item === 'bigint' || item instanceof ExactNumber ? `${prefix}${item}` : item,
    indent
  );
  return unmarkNumbers(json, prefix);
};

/** Exact JSON value of a response, or undefined if its body is not JSON. */
export const getResponseJson = (
  response: Pick<ResponseSide, 'rawBody' | 'parsedJson'> | null
): unknown =>
  response?.parsedJson === undefined || response.rawBody === null
    ? response?.parsedJson
    : parseJson(response.rawBody);
