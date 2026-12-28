import { describe, expect, it } from 'vitest';
import {
  extractCurlCommand,
  normalizeLineContinuations,
  tokenize,
} from './tokenizer';

const values = (input: string) => tokenize(input).map((token) => token.value);

describe('tokenize', () => {
  it('splits on any run of whitespace', () => {
    expect(values('  curl \t -L\n https://a.test  ')).toEqual([
      'curl',
      '-L',
      'https://a.test',
    ]);
  });

  it('returns no tokens for blank input', () => {
    expect(tokenize(' \n\t ')).toEqual([]);
  });

  it('keeps everything inside single quotes literal', () => {
    expect(tokenize(`-d '{"a": "b\\n  c"}'`)).toEqual([
      { value: '-d', quoted: false },
      { value: '{"a": "b\\n  c"}', quoted: true, quoteType: "'" },
    ]);
  });

  it('resolves escaped quotes and backslashes inside double quotes only', () => {
    expect(tokenize('"say \\"hi\\" C:\\\\dir \\n it\'s"')).toEqual([
      { value: 'say "hi" C:\\dir \\n it\'s', quoted: true, quoteType: '"' },
    ]);
  });

  it('resolves escaped quotes and backslashes outside quotes', () => {
    expect(values(`it\\'s \\"x\\" a\\\\b`)).toEqual(["it's", '"x"', 'a\\b']);
  });

  it('keeps an unterminated quote as one quoted token', () => {
    expect(tokenize("-d 'a b")[1]).toEqual({
      value: 'a b',
      quoted: true,
      quoteType: "'",
    });
    expect(tokenize('-d "a b')[1]).toEqual({
      value: 'a b',
      quoted: true,
      quoteType: '"',
    });
  });

  it('treats a trailing lone backslash as text', () => {
    expect(values('a \\')).toEqual(['a', '\\']);
  });
});

describe('normalizeLineContinuations', () => {
  it.each([
    ['LF', 'curl \\\n  -L \\\n  x'],
    ['CRLF', 'curl \\\r\n  -L \\\r\n  x'],
    ['spaces after the backslash', 'curl \\  \n-L \\ \nx'],
  ])('joins continued lines with %s', (_, input) => {
    const joined = normalizeLineContinuations(input);
    expect(joined).not.toMatch(/[\\\r\n]/);
    expect(joined.split(/ +/)).toEqual(['curl', '-L', 'x']);
  });

  it('keeps newlines that are not continued', () => {
    expect(normalizeLineContinuations('a\nb')).toBe('a\nb');
  });
});

describe('extractCurlCommand', () => {
  it.each([
    ['leading whitespace', '\n  curl https://a.test', 'curl https://a.test'],
    ['a newline after curl', 'curl\nhttps://a.test', 'curl\nhttps://a.test'],
    ['CRLF after curl', 'curl\r\nhttps://a.test', 'curl\r\nhttps://a.test'],
    ['a tab after curl', 'curl\thttps://a.test', 'curl\thttps://a.test'],
    [
      'text before the command',
      'Run this:\n\n  curl https://a.test\n-L',
      '  curl https://a.test\n-L',
    ],
  ])('finds the command with %s', (_, input, expected) => {
    expect(extractCurlCommand(input)).toBe(expected);
  });

  it.each(['', 'wget https://a.test', 'curly braces', 'I like curl'])(
    'returns null for %j',
    (input) => {
      expect(extractCurlCommand(input)).toBeNull();
    }
  );
});
