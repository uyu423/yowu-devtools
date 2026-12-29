import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExactNumber, getResponseJson, parseJson, stringifyJson } from '.';

const nativeParse = JSON.parse;
afterEach(() => {
  JSON.parse = nativeParse;
});

describe('parseJson', () => {
  it('keeps integers beyond the safe range exact', () => {
    expect(
      parseJson('{"up":9007199254740993,"down":-9007199254740993,"list":[12345678901234567890]}')
    ).toEqual({ up: 9007199254740993n, down: -9007199254740993n, list: [12345678901234567890n] });
  });

  it('reads an exponent or a zero fraction as the integer it stands for', () => {
    expect(parseJson('[9007199254740993.0, 9.007199254740993e15, 90071992547409930e-1, 1E20]')).toEqual([
      9007199254740993n,
      9007199254740993n,
      9007199254740993n,
      100000000000000000000n,
    ]);
  });

  it('leaves every other value as JSON.parse returns it', () => {
    const text =
      '[9007199254740991,-9007199254740991,1.5,1e300,"9007199254740993",true,null,{"__proto__":[-0]}]';
    expect(parseJson(text)).toEqual(JSON.parse(text.replace('-0', '0')));
  });

  it('keeps fractions and sizes that JavaScript cannot store as they are written', () => {
    const sources = ['9007199254740993.5', '0.1234567890123456789', '-1e400', '1e-400'];
    const numbers = parseJson(`[${sources}]`) as unknown[];
    expect(numbers.every((number) => number instanceof ExactNumber)).toBe(true);
    expect(numbers.map(String)).toEqual(sources);
  });

  it('is exact in browsers that do not expose the source text', () => {
    JSON.parse = (text, reviver) =>
      nativeParse(text, reviver && ((key, value) => reviver(key, value)));
    expect(parseJson('{"id":9007199254740993,"n":1}')).toEqual({ id: 9007199254740993n, n: 1 });
  });

  it('rejects invalid JSON', () => {
    expect(() => parseJson('{oops}')).toThrow(SyntaxError);
  });
});

describe('stringifyJson', () => {
  it('writes large integers as plain numbers', () => {
    expect(stringifyJson({ id: 9007199254740993n, s: '1' }, 2)).toBe(
      '{\n  "id": 9007199254740993,\n  "s": "1"\n}'
    );
  });

  it('writes exact numbers where JSON.rawJSON is missing', () => {
    vi.stubGlobal('JSON', { stringify: JSON.stringify, parse: JSON.parse });
    expect(stringifyJson([9007199254740993n, new ExactNumber('1e400')])).toBe(
      '[9007199254740993,1e400]'
    );
  });
});

describe('getResponseJson', () => {
  it('reads the exact value of a stored response from its text', () => {
    expect(
      getResponseJson({ rawBody: '[9007199254740993]', parsedJson: [9007199254740992] })
    ).toEqual([9007199254740993n]);
  });

  it('has no value without a response or for a body that is not JSON', () => {
    expect(getResponseJson(null)).toBeUndefined();
    expect(getResponseJson({ rawBody: '<p>' })).toBeUndefined();
  });
});
