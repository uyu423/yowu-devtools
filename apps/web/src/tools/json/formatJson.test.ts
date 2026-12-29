import { describe, expect, it } from 'vitest';
import { formatJson } from './formatJson';

const format = (input: string, sortKeys = false) =>
  formatJson({ input, indent: 2, sortKeys });

describe('numbers', () => {
  it.each([
    '9007199254740993',
    '-9007199254740993',
    '12345678901234567890',
    // Exact in JavaScript, which would write 1e+21
    '1000000000000000000000',
    '0.12345678901234567890',
    '9007199254740993.5',
    '9.007199254740993e15',
    '1e400',
    '-1.5E+400',
    '1e-400',
    '-0',
    '-0.0',
  ])('keeps %s as it is written', (number) => {
    expect(format(number).minified).toBe(number);
    const { formatted, minified } = format(`{"a":[${number},1],"b":${number}}`);
    expect(minified).toBe(`{"a":[${number},1],"b":${number}}`);
    expect(formatted).toBe(
      `{\n  "a": [\n    ${number},\n    1\n  ],\n  "b": ${number}\n}`
    );
  });

  it.each([
    ['1.0', '1'],
    ['1.50', '1.5'],
    ['-0.5', '-0.5'],
    ['9007199254740991', '9007199254740991'],
    ['9007199254740992', '9007199254740992'],
    ['0.30000000000000004', '0.30000000000000004'],
    ['0.10000000000000000000', '0.1'],
    ['1.50e3', '1500'],
    ['25E-1', '2.5'],
    ['1e-7', '1e-7'],
    ['0.00000010', '1e-7'],
    ['1E23', '1e+23'],
    ['0e400', '0'],
  ])('writes %s as %s, which is the same value', (number, expected) => {
    const result = format(`[${number}]`);
    expect(result.minified).toBe(`[${expected}]`);
    expect(result.exactNumberPrefix).toBeUndefined();
    expect(result.data).toEqual([Number(number)]);
  });

  it('marks only the numbers that need it', () => {
    const { data, exactNumberPrefix } = format('[9007199254740993, 1, "1e400"]');
    expect(data).toEqual([`${exactNumberPrefix}9007199254740993`, 1, '1e400']);
  });
});

describe('text', () => {
  it('leaves numbers in strings and keys alone', () => {
    const input = String.raw`{"1e400":"9007199254740993","a\"1e400":"\\","\\\"":9007199254740993,"é":"-0"}`;
    expect(format(input).minified).toBe(input);
    expect(Object.keys(format(input).data as object)).toEqual([
      '1e400',
      'a"1e400',
      '\\"',
      'é',
    ]);
  });

  it('sorts keys and keeps the digits', () => {
    expect(format('{"b":{"d":1e400,"c":null},"a":9007199254740993}', true).minified).toBe(
      '{"a":9007199254740993,"b":{"c":null,"d":1e400}}'
    );
  });

  it.each([
    '{9007199254740993:1}',
    '[09007199254740993]',
    '[9007199254740993.]',
    '[1e400e1]',
    '[+9007199254740993]',
    '[9007199254740993',
    '["9007199254740993',
    '["\\',
  ])('rejects %s with the message of the browser', (input) => {
    let message = '';
    try {
      JSON.parse(input);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).not.toBe('');
    expect(() => format(input)).toThrow(new SyntaxError(message));
  });
});
