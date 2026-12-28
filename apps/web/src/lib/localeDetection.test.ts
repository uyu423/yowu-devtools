import { describe, expect, it, vi } from 'vitest';
import { LOCALE_STORAGE_KEY } from './constants';
import { detectLocale, getStoredLocale, saveLocale } from './i18nUtils';

const speak = (language: string) => vi.stubGlobal('navigator', { language });

describe('detectLocale', () => {
  it('prefers the URL, then the stored choice, then the browser', () => {
    speak('es-MX');
    saveLocale('ja-JP');
    expect(detectLocale('/ko-KR/json/')).toBe('ko-KR');
    expect(detectLocale('/json/')).toBe('ja-JP');
    localStorage.clear();
    expect(detectLocale('/json/')).toBe('es-ES');
  });

  it.each(['fr-FR', ''])('uses English for the browser language %j', (language) => {
    speak(language);
    expect(detectLocale('/json/')).toBe('en-US');
  });

  it('ignores a stored value that is not a supported locale', () => {
    speak('ko');
    localStorage.setItem(LOCALE_STORAGE_KEY, 'xx-XX');
    expect(getStoredLocale()).toBeNull();
    expect(detectLocale('/')).toBe('ko-KR');
  });
});
