import { describe, expect, it } from 'vitest';
import { convertUrl } from './convert';

describe('convertUrl', () => {
  it('encodes and decodes a component', () => {
    expect(convertUrl({ input: 'a b&c+d', mode: 'encode', plusForSpace: false })).toEqual({
      result: 'a%20b%26c%2Bd',
      error: null,
    });
    expect(
      convertUrl({ input: 'a%20b%26c+d', mode: 'decode', plusForSpace: false }).result
    ).toBe('a b&c+d');
  });

  it('writes and reads a space as +', () => {
    expect(convertUrl({ input: 'a b+', mode: 'encode', plusForSpace: true }).result).toBe(
      'a+b%2B'
    );
    expect(convertUrl({ input: 'a+b%2B', mode: 'decode', plusForSpace: true }).result).toBe(
      'a b+'
    );
  });

  it('reports what cannot be converted', () => {
    const decoded = convertUrl({ input: '%', mode: 'decode', plusForSpace: false });
    expect(decoded.result).toBe('');
    expect(decoded.error).toBeTruthy();
    // Half of a surrogate pair has no UTF-8 form
    expect(convertUrl({ input: '\uD800', mode: 'encode', plusForSpace: false }).error).toBeTruthy();
  });

  it('gives nothing for an empty input', () => {
    expect(convertUrl({ input: '', mode: 'decode', plusForSpace: true })).toEqual({
      result: '',
      error: null,
    });
  });
});
