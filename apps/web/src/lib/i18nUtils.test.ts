import { describe, expect, it } from 'vitest';
import {
  buildLocalePath,
  getBestMatchLocale,
  getLocaleFromUrl,
  getToolPathFromUrl,
} from './i18nUtils';

describe('buildLocalePath', () => {
  it.each([
    ['en-US', '/', '/'],
    ['en-US', '/json', '/json/'],
    ['en-US', '/json/', '/json/'],
    ['ko-KR', '/', '/ko-KR/'],
    ['ko-KR', '/json', '/ko-KR/json/'],
    ['ko-KR', 'json', '/ko-KR/json/'],
  ] as const)('%s + %s -> %s', (locale, path, expected) => {
    expect(buildLocalePath(locale, path)).toBe(expected);
  });
});

describe('getToolPathFromUrl', () => {
  it.each([
    ['/', '/'],
    ['/json', '/json'],
    ['/json/', '/json'],
    ['/ko-KR', '/'],
    ['/ko-KR/', '/'],
    ['/ko-KR/json/', '/json'],
  ])('%s -> %s', (pathname, expected) => {
    expect(getToolPathFromUrl(pathname)).toBe(expected);
  });
});

describe('locale lookup', () => {
  it('reads the locale from the first path segment', () => {
    expect(getLocaleFromUrl('/ja-JP/time/')).toBe('ja-JP');
    expect(getLocaleFromUrl('/time/')).toBeNull();
    expect(getLocaleFromUrl('/')).toBeNull();
  });

  it('matches browser languages by full code, then by language', () => {
    expect(getBestMatchLocale('ko-KR')).toBe('ko-KR');
    expect(getBestMatchLocale('es-MX')).toBe('es-ES');
    expect(getBestMatchLocale('fr-FR')).toBeNull();
  });
});
