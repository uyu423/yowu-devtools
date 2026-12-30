import { describe, expect, it, vi } from 'vitest';
import { countText, validateUrl } from './count';

const counts = (text: string) => Object.fromEntries(countText(text));

describe('countText', () => {
  it('counts characters as they are seen, and bytes as UTF-8', () => {
    // A family emoji is one character of 18 bytes; "é" as two code points is one of 3
    expect(counts('a 👨‍👩‍👧 e\u0301')).toEqual({
      characters: 5,
      charactersNoSpaces: 3,
      words: 3,
      lines: 1,
      bytes: 24,
    });
  });

  it('counts lines of every kind of line break', () => {
    expect(counts('a\r\nb\rc\nd').lines).toBe(4);
  });

  it('counts nothing in an empty text', () => {
    expect(counts('')).toEqual({
      characters: 0,
      charactersNoSpaces: 0,
      words: 0,
      lines: 0,
      bytes: 0,
    });
  });

  it('counts code points without Intl.Segmenter', () => {
    const Segmenter = Intl.Segmenter;
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
    try {
      expect(counts('e\u0301😀').characters).toBe(3);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(Intl.Segmenter).toBe(Segmenter);
  });
});

describe('validateUrl', () => {
  it.each([
    ['https://example.com/a.txt', { isValid: true }],
    ['http://example.com', { isValid: true }],
    [' ', { isValid: false, error: 'urlEmpty' }],
    ['example.com', { isValid: false, error: 'urlInvalid' }],
    ['ftp://example.com/a', { isValid: false, error: 'urlProtocolInvalid' }],
  ])('judges %j', (url, expected) => {
    expect(validateUrl(url)).toEqual(expected);
  });
});
