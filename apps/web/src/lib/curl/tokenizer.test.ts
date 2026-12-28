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

describe('tokenize: POSIX words', () => {
  // Expected values are what bash passes to the command
  it.each([
    [String.raw`'it'\''s'`, ["it's"]],
    [`X-A:' b'"c"d`, ['X-A: bcd']],
    [`-H''X -d ''`, ['-HX', '-d', '']],
    [`"" '' ' '`, ['', '', ' ']],
    [String.raw`a\&b \$HOME a\ b`, ['a&b', '$HOME', 'a b']],
    [String.raw`"\$5 \`x\` \a"`, ['$5 `x` \\a']],
    ['"a\\\nb"', ['ab']],
    ["'a\\\n b'", ['a\\\n b']],
    ['a # comment\nb#c', ['a', 'b#c']],
    ['$"a b"', ['a b']],
  ])('splits %j', (input, expected) => {
    expect(values(input)).toEqual(expected);
  });

  it.each([
    [String.raw`$'it\'s\n\ttab \\ \"q\"'`, `it's\n\ttab \\ "q"`],
    [String.raw`$'\u0021\u597d\ud83d\ude00\U0001f600'`, '!好😀😀'],
    [String.raw`$'\xed\x95\x9c \101'`, '한 A'],
    [String.raw`$'\cA\e\q'`, '\x01\x1b\\q'],
    [String.raw`a$'b'c`, 'abc'],
    [String.raw`$'open`, 'open'],
  ])('decodes the ANSI-C quoted %j', (input, expected) => {
    expect(values(input)).toEqual([expected]);
  });

  it('marks what the shell would expand, and only that', () => {
    const expanded = (input: string) =>
      tokenize(input)
        .filter((token) => token.expands)
        .map((token) => token.value);
    expect(expanded(`$A "x $B" "\${C}" '$D' \\$E "\\$F" 5$ $'$G'`)).toEqual([
      '$A',
      'x $B',
      '${C}',
    ]);
    expect(expanded('"a $(cat "x y") b" $(id -u (1)) `date +%s` `x')).toEqual([
      'a $(cat "x y") b',
      '$(id -u (1))',
      '`date +%s`',
      '`x',
    ]);
    expect(expanded('$(open')).toEqual(['$(open']);
  });

  it('keeps the backslashes of an unquoted Windows path', () => {
    expect(values(String.raw`-o C:\tmp\new.txt f=@D:\x.png`)).toEqual([
      '-o',
      String.raw`C:\tmp\new.txt`,
      String.raw`f=@D:\x.png`,
    ]);
  });
});

describe('tokenize: Windows command prompt', () => {
  it('reads what Chrome copies as "cURL (cmd)"', () => {
    const input = [
      'curl ^"https://a.test/?a=1^&b=%^20^" ^',
      '  -H ^"x-quote: ^\\^"v^\\^"^" ^',
      '  -H ^"x-note: it\'s^" ^',
      '  --data-raw ^"^{^\\^"a^\\^":^\\^"1^\\^\\2^\\^"^}^',
      '',
      'end^"',
    ].join('\r\n');
    expect(values(input)).toEqual([
      'curl',
      'https://a.test/?a=1&b=%20',
      '-H',
      'x-quote: "v"',
      '-H',
      "x-note: it's",
      '--data-raw',
      '{"a":"1\\2"}\nend',
    ]);
  });

  it('continues lines after ^ and keeps ^ inside plain quotes', () => {
    expect(
      values('curl "https://a.test/" ^ \n  -d "a^b" ^\r\n-d "{""c"":1}" -o C:\\x')
    ).toEqual([
      'curl',
      'https://a.test/',
      '-d',
      'a^b',
      '-d',
      '{"c":1}',
      '-o',
      'C:\\x',
    ]);
  });

  it('does not mistake carets in a shell command for it', () => {
    expect(values(`-d '{"re":" ^\\"x\\" "}' a^b $'it\\'s ^x'`)).toEqual([
      '-d',
      '{"re":" ^\\"x\\" "}',
      'a^b',
      "it's ^x",
    ]);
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
    ['a shell prompt', '$ curl https://a.test', 'curl https://a.test'],
    ['the Windows name', 'curl.exe https://a.test', 'curl.exe https://a.test'],
    [
      'text before a prompt',
      'Run:\n  $ curl https://a.test',
      '  curl https://a.test',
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
