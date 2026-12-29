export interface JsonFormatRequest {
  input: string;
  indent: 2 | 4;
  sortKeys: boolean;
}

export interface FormattedJson {
  /** Parsed value; numbers in exactNumberPrefix form are strings */
  data: unknown;
  formatted: string;
  minified: string;
  /**
   * Set if the document has numbers that JavaScript would change. In `data` each of them
   * is a string: this prefix and then the number as it is written in the document.
   */
  exactNumberPrefix?: string;
}

const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i;

/** Digits and exponent without the sign, the same for 1.50e3 and 1500 */
export function normalizeNumber(text: string): string {
  const [mantissa, exponent = '0'] = text.replace(/^-/, '').split(/e/i);
  const [integer, fraction = ''] = mantissa.split('.');
  const digits = (integer + fraction).replace(/^0+/, '');
  let end = digits.length;
  while (digits[end - 1] === '0') end--;
  if (end === 0) return '0';
  return `${digits.slice(0, end)}e${Number(exponent) - fraction.length + digits.length - end}`;
}

/** Whether JavaScript would write another value than the document: 1.0 as 1 is the same */
function changesInJavaScript(source: string): boolean {
  const value = Number(source);
  const written = String(value);
  if (written === source) return false;
  // Large integers also stay as they are instead of becoming 1e+21
  if (!Number.isFinite(value) || Object.is(value, -0) || /^-?\d+$/.test(source)) return true;
  return normalizeNumber(written) !== normalizeNumber(source);
}

/**
 * Replaces the numbers JavaScript would change with strings, or returns null if there are
 * none. Runs over every character of large documents, so it only looks closer at numbers
 * with an exponent, more than 15 digits or a leading "-0".
 */
function markExactNumbers(input: string, prefix: string): string | null {
  const parts: string[] = [];
  let copied = 0;
  let index = 0;
  while (index < input.length) {
    const code = input.charCodeAt(index);
    if (code === 34 /* " */) {
      index++;
      while (index < input.length) {
        const inString = input.charCodeAt(index);
        if (inString === 34) break;
        index += inString === 92 /* \ */ ? 2 : 1;
      }
      index++;
      continue;
    }
    if (code !== 45 /* - */ && !(code >= 48 && code <= 57)) {
      index++;
      continue;
    }

    const start = index;
    let digits = 0;
    let hasExponent = false;
    for (; index < input.length; index++) {
      const inNumber = input.charCodeAt(index);
      if (inNumber >= 48 && inNumber <= 57) digits++;
      else if (inNumber === 69 || inNumber === 101 /* E, e */) hasExponent = true;
      else if (inNumber !== 43 && inNumber !== 45 && inNumber !== 46 /* + - . */) break;
    }
    const isNegativeZero = code === 45 && input.charCodeAt(start + 1) === 48;
    if (digits <= 15 && !hasExponent && !isNegativeZero) continue;

    const source = input.slice(start, index);
    if (!NUMBER.test(source) || !changesInJavaScript(source)) continue;
    parts.push(input.slice(copied, start), `"${prefix}${source}"`);
    copied = index;
  }
  if (parts.length === 0) return null;
  parts.push(input.slice(copied));
  return parts.join('');
}

/** Sorts by code unit. Unlike assignment, fromEntries keeps a key named "__proto__". */
function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortJsonKeys((value as Record<string, unknown>)[key])])
  );
}

/** Random, so that no document contains it */
export const createNumberPrefix = () => `number-${Math.random().toString(36).slice(2)}:`;

/** Turns the marked strings in JSON text back into numbers */
export const unmarkNumbers = (json: string, prefix: string) =>
  json.replace(new RegExp(`"${prefix}([^"]+)"`, 'g'), '$1');

/**
 * Parses a document without changing the value of any number. JSON.rawJSON and the source
 * text in revivers would do the same, but only in recent browsers, and a reviver makes
 * parsing large documents several times slower.
 *
 * @throws SyntaxError of JSON.parse for the original text
 */
export function parseExactJson(
  input: string
): Pick<FormattedJson, 'data' | 'exactNumberPrefix'> {
  // Always first: with a string instead of a number, {1e400:0} would be valid
  const data: unknown = JSON.parse(input);
  const prefix = createNumberPrefix();
  const marked = markExactNumbers(input, prefix);
  return marked === null ? { data } : { data: JSON.parse(marked), exactNumberPrefix: prefix };
}

/**
 * Formats a document without changing the value of any number.
 *
 * @throws SyntaxError of JSON.parse for the original text
 */
export function formatJson({ input, indent, sortKeys }: JsonFormatRequest): FormattedJson {
  const { data: source, exactNumberPrefix } = parseExactJson(input);
  const data = sortKeys ? sortJsonKeys(source) : source;
  const formatted = JSON.stringify(data, null, indent);
  const minified = JSON.stringify(data);
  if (exactNumberPrefix === undefined) return { data, formatted, minified };
  return {
    data,
    formatted: unmarkNumbers(formatted, exactNumberPrefix),
    minified: unmarkNumbers(minified, exactNumberPrefix),
    exactNumberPrefix,
  };
}
