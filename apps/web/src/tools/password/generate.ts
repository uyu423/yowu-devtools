import {
  MAX_COUNT,
  MAX_LENGTH,
  MIN_LENGTH,
  type PasswordToolState,
} from './state';

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`';

const SIMILAR = 'ILOilo01';
const AMBIGUOUS_SYMBOLS = '{}[]()/\\\'"`~,;:.<>';

export type Strength = 'weak' | 'medium' | 'strong' | 'very-strong';

/** What is wrong with the options. The view has the texts. */
export type OptionsError = 'charType' | 'length';

const without = (text: string, excluded: string) =>
  [...text].filter((char) => !excluded.includes(char)).join('');

/** Characters that the options allow */
export function buildCharset(options: PasswordToolState): string {
  const similar = options.excludeSimilar ? SIMILAR : '';
  const ambiguous = options.excludeAmbiguous ? AMBIGUOUS_SYMBOLS : '';
  return [
    options.includeUppercase && without(UPPERCASE, similar),
    options.includeLowercase && without(LOWERCASE, similar),
    options.includeNumbers && without(NUMBERS, similar),
    options.includeSymbols && without(SYMBOLS, ambiguous),
  ]
    .filter(Boolean)
    .join('');
}

/** Judges the entropy: the length together with the size of the character set */
export function rateStrength(length: number, charsetSize: number): Strength {
  const entropy = length * Math.log2(charsetSize);
  if (entropy < 28) return 'weak';
  if (entropy < 40) return 'medium';
  if (entropy < 60) return 'strong';
  return 'very-strong';
}

function createPassword(charset: string, length: number): string {
  // The 256 values of a byte cannot be shared out evenly among the characters.
  // Bytes above the last full multiple are replaced by new ones: with a plain
  // remainder they would favour the first characters.
  const limit = 256 - (256 % charset.length);
  const randomBytes = new Uint8Array(length);

  let password = '';
  while (password.length < length) {
    crypto.getRandomValues(randomBytes);
    for (const byte of randomBytes) {
      if (byte < limit && password.length < length) {
        password += charset[byte % charset.length];
      }
    }
  }
  return password;
}

interface Generated {
  passwords: string[];
  /** All passwords have the same one: it depends only on the options */
  strength?: Strength;
  /** Why there are no passwords. `failure` is what the random source has thrown. */
  error?: OptionsError | { failure: unknown };
}

export function createPasswords(options: PasswordToolState): Generated {
  const { length, count } = options;
  const charset = buildCharset(options);
  if (!charset) return { passwords: [], error: 'charType' };
  // Stored data and links bypass the form
  if (length < MIN_LENGTH || length > MAX_LENGTH) {
    return { passwords: [], error: 'length' };
  }
  try {
    return {
      passwords: Array.from({ length: Math.min(count, MAX_COUNT) }, () =>
        createPassword(charset, length)
      ),
      strength: rateStrength(length, charset.length),
    };
  } catch (failure) {
    return { passwords: [], error: { failure } };
  }
}
