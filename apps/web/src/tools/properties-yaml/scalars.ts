// How YAML reads a value without quotes. Spring uses SnakeYAML, which follows
// YAML 1.1; most other parsers follow the core schema of YAML 1.2.

export interface Scalar {
  type: 'string' | 'null' | 'boolean' | 'integer' | 'float' | 'merge';
  /** What a String property in Java gets */
  text: string;
}

const NULL = /^(?:~|null|Null|NULL|)$/;
const FLOAT_WORD = /^([-+]?)\.(?:(inf|Inf|INF)|nan|NaN|NAN)$/;

const BOOLEAN_11 =
  /^(?:(yes|Yes|YES|true|True|TRUE|on|On|ON)|no|No|NO|false|False|FALSE|off|Off|OFF)$/;
const INTEGER_11 =
  /^[-+]?(?:0b_*[01][01_]*|0_*[0-7][0-7_]*|0x_*[\da-fA-F][\da-fA-F_]*|0|[1-9][\d_]*(?::[0-5]?\d)*)$/;
const FLOAT_11 =
  /^(?:[-+]?\d[\d_]*\.[\d_]*(?:[eE][-+]?\d+)?|[-+]?\d[\d_]*[eE][-+]?\d+|[-+]?\.\d[\d_]*(?:[eE][-+]?\d+)?|[-+]?\d[\d_]*(?::[0-5]?\d)+\.[\d_]*)$/;

const BOOLEAN_12 = /^(?:(true|True|TRUE)|false|False|FALSE)$/;
const INTEGER_12 = /^(?:[-+]?\d+|0o[0-7]+|0x[\da-fA-F]+)$/;
const FLOAT_12 = /^[-+]?(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][-+]?\d+)?$/;

const DATE =
  /^\d{4}-(?:\d\d-\d\d|\d\d?-\d\d?(?:[Tt]|[ \t]+)\d\d?:\d\d:\d\d(?:\.\d*)?(?:[ \t]*(?:Z|[-+]\d\d?(?::?\d\d)?))?)$/;

/** Dates are text for Spring Boot, but not for every YAML 1.1 parser */
export const isDate = (text: string) => DATE.test(text);

/** Double.toString() of Java */
export function toJavaDouble(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const sign = value < 0 || Object.is(value, -0) ? '-' : '';
  if (value === 0) return `${sign}0.0`;
  const [mantissa, power] = Math.abs(value).toExponential().split('e');
  const digits = mantissa.replace('.', '');
  const exponent = Number(power);
  if (exponent < -3 || exponent >= 7) {
    return `${sign}${digits[0]}.${digits.slice(1) || '0'}E${exponent}`;
  }
  if (exponent < 0) return `${sign}0.${'0'.repeat(-exponent - 1)}${digits}`;
  const whole = digits.slice(0, exponent + 1).padEnd(exponent + 1, '0');
  return `${sign}${whole}.${digits.slice(exponent + 1) || '0'}`;
}

/** Splits off the sign, which BigInt() does not read in front of 0x */
function splitSign(text: string): [boolean, string] {
  return [text.startsWith('-'), text.replace(/^[-+]/, '')];
}

const sumOfSixties = <T>(text: string, read: (part: string) => T, add: (sum: T, part: T) => T) =>
  text.split(':').map(read).reduce(add);

function readInteger11(text: string): string {
  const [isNegative, digits] = splitSign(text.replaceAll('_', ''));
  const value = digits.includes(':')
    ? sumOfSixties(digits, BigInt, (sum, part) => sum * 60n + part)
    : BigInt(/^0\d/.test(digits) ? `0o${digits}` : digits);
  return String(isNegative ? -value : value);
}

function readFloat11(text: string): string {
  const [isNegative, digits] = splitSign(text.replaceAll('_', ''));
  const value = sumOfSixties(digits, Number, (sum, part) => sum * 60 + part);
  return toJavaDouble(isNegative ? -value : value);
}

function readFloatWord(text: string): string | null {
  const match = FLOAT_WORD.exec(text);
  if (!match) return null;
  const [, sign, infinity] = match;
  if (!infinity) return sign ? null : 'NaN';
  return sign === '-' ? '-Infinity' : 'Infinity';
}

/** Reads a value as Spring Boot does */
export function readYaml11(text: string): Scalar {
  const boolean = BOOLEAN_11.exec(text);
  if (boolean) return { type: 'boolean', text: String(!!boolean[1]) };
  if (INTEGER_11.test(text)) {
    return { type: 'integer', text: readInteger11(text) };
  }
  if (FLOAT_11.test(text)) return { type: 'float', text: readFloat11(text) };
  const word = readFloatWord(text);
  if (word) return { type: 'float', text: word };
  if (text === '<<') return { type: 'merge', text };
  if (NULL.test(text)) return { type: 'null', text: '' };
  return { type: 'string', text };
}

/** Reads a value with the tag !!float, for which 0123 is not an octal number */
export function readFloatTag(text: string): Scalar | null {
  if (/^[-+]?\d[\d_]*(?::\d[\d_]*)*$/.test(text)) {
    return { type: 'float', text: readFloat11(text) };
  }
  const scalar = readYaml11(text);
  return scalar.type === 'float' ? scalar : null;
}

/** Reads a value by the core schema of YAML 1.2, written as Java would */
export function readYaml12(text: string): Scalar {
  const boolean = BOOLEAN_12.exec(text);
  if (boolean) return { type: 'boolean', text: String(!!boolean[1]) };
  if (INTEGER_12.test(text)) {
    const [isNegative, digits] = splitSign(text);
    const value = BigInt(digits);
    return { type: 'integer', text: String(isNegative ? -value : value) };
  }
  if (FLOAT_12.test(text)) {
    return { type: 'float', text: toJavaDouble(Number(text)) };
  }
  const word = readFloatWord(text);
  if (word) return { type: 'float', text: word };
  if (NULL.test(text)) return { type: 'null', text: '' };
  return { type: 'string', text };
}

// What a value without quotes can look like at all, on one line and outside of
// [ ] and { }. Stricter than YAML.
const PLAIN = /^(?:[\p{L}\p{N}_./$+(]|-(?=[\p{L}\p{N}_./]))[^\p{C}\p{Zl}\p{Zp}\t]*$/u;
const NOT_PLAIN = /:(?: |$)| #| $/;
/** Not text for some YAML 1.1 parsers, although it is for SnakeYAML */
const OTHER_WORDS =
  /^(?:[yYnN]|=|[-+]?\.+|[-+]?[\d.:]*_[\d_.:]*|[-+]?\d+(?::\d+)+\.?\d*|[-+]?0[xbo][\da-fA-F_]*)$/;

/** Whether every parser reads the text without quotes as this text */
export function isPlain(text: string, isKey = false): boolean {
  if (!PLAIN.test(text) || NOT_PLAIN.test(text)) return false;
  if (OTHER_WORDS.test(text) || isDate(text)) return false;
  return [readYaml11(text), readYaml12(text)].every(
    (scalar) =>
      scalar.type !== 'null' &&
      scalar.text === text &&
      // Spring turns the key 1 into [1]
      (scalar.type === 'string' || !isKey)
  );
}

const ESCAPES: Record<string, string> = {
  '\\': '\\\\',
  '"': '\\"',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
};
// Everything invisible and lone surrogates
const TO_ESCAPE = /["\\]|[\p{Cc}\p{Zl}\p{Zp}\p{Surrogate}\ufeff\ufffe\uffff]/gu;

export const quote = (text: string) =>
  `"${text.replace(
    TO_ESCAPE,
    (character) =>
      ESCAPES[character] ??
      `\\u${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`
  )}"`;
