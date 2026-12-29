import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, type InitialEntry } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { enUS, esES, koKR } from '@/i18n';
import { LOCALE_STORAGE_KEY } from '@/lib/constants';
import '@/test/loadTexts';
import { useI18n } from '../useI18nHooks';

// Incomplete translation. A missing language is in languageLoading.test.tsx
vi.mock('@/i18n/ja-JP', async (importOriginal) => {
  const { jaJP } = await importOriginal<typeof import('@/i18n/ja-JP')>();
  return { jaJP: { ...jaJP, common: {} } };
});

function setup(entry: InitialEntry) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[entry]}>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
  return renderHook(() => ({ ...useI18n(), location: useLocation() }), {
    wrapper,
  }).result;
}

const browser = (language: string, userAgent = 'Mozilla/5.0 Chrome/140') => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
};
const choose = (locale: string) =>
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);

beforeEach(() => browser('en-US'));

describe('locale', () => {
  it('comes from the URL and is remembered and announced to the document', () => {
    choose('es-ES');
    const { current } = setup('/ko-KR/json/');
    expect(current.locale).toBe('ko-KR');
    expect(current.resources).toEqual(koKR);
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ko-KR');
    expect(document.documentElement.lang).toBe('ko-KR');
  });

  it('comes from the browser on the first visit', () => {
    browser('es-MX');
    expect(setup('/json/').current.t('common.copy')).toBe(esES.common.copy);
    // This was no choice of the user
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
  });

  it('does not replace a stored language it does not know', () => {
    choose('fr-FR');
    expect(setup('/ko-KR/json/').current.locale).toBe('ko-KR');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('fr-FR');
  });

  it('falls back to English', () => {
    browser('fr-FR');
    expect(setup('/json/').current.locale).toBe('en-US');
  });
});

describe('redirect to the chosen locale', () => {
  it('keeps the shared content of the link', () => {
    choose('ko-KR');
    const state = { sharedPayload: 'abc' };
    const { location } = setup({ pathname: '/json/', hash: '#d=abc', state })
      .current;
    expect(location).toMatchObject({
      pathname: '/ko-KR/json/',
      hash: '#d=abc',
      state,
    });
  });

  it.each([
    ['the URL already names a locale', '/es-ES/json/', 'ko-KR'],
    ['English was chosen', '/json/', 'en-US'],
  ])('does not happen when %s', (_, path, locale) => {
    choose(locale);
    expect(setup(path).current.location.pathname).toBe(path);
  });

  it('does not happen for search engines', () => {
    browser('en-US', 'Mozilla/5.0 (compatible; Googlebot/2.1)');
    choose('ko-KR');
    expect(setup('/json/').current.location.pathname).toBe('/json/');
  });
});

describe('setLocale', () => {
  it('moves to the same tool in the new language and keeps the fragment', () => {
    const result = setup('/json/#d=abc');
    act(() => result.current.setLocale('ko-KR'));
    expect(result.current.location).toMatchObject({
      pathname: '/ko-KR/json/',
      hash: '#d=abc',
    });
    expect(result.current.t('common.copy')).toBe(koKR.common.copy);
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ko-KR');
  });

  it('keeps router state, where the content of a shared link lives', () => {
    const state = { sharedPayload: 'abc' };
    const result = setup({ pathname: '/json/', state });
    act(() => result.current.setLocale('ko-KR'));
    expect(result.current.location).toMatchObject({
      pathname: '/ko-KR/json/',
      hash: '',
      search: '',
      state,
    });
  });

  it('works when the choice cannot be stored', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const result = setup('/json/');
    act(() => result.current.setLocale('ko-KR'));
    expect(result.current.locale).toBe('ko-KR');
  });

  it('returns to the address without prefix for English and stays there', () => {
    const result = setup('/ko-KR/');
    act(() => result.current.setLocale('en-US'));
    expect(result.current.location.pathname).toBe('/');
    expect(result.current.locale).toBe('en-US');
  });

  it('shows English at once in a browser of another language', () => {
    browser('ko-KR');
    const result = setup('/json/');
    expect(result.current.locale).toBe('ko-KR');
    act(() => result.current.setLocale('en-US'));
    expect(result.current.location.pathname).toBe('/json/');
    expect(result.current.locale).toBe('en-US');
  });

  it('does nothing for the current language', () => {
    const result = setup('/ko-KR/json/');
    const before = result.current.location;
    act(() => result.current.setLocale('ko-KR'));
    expect(result.current.location).toBe(before);
  });
});

describe('t', () => {
  it('uses English for a missing translation', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(setup('/ja-JP/').current.t('common.copy')).toBe(enUS.common.copy);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('common.copy'));
  });

  it.each(['common.nope', 'nope.deep.key', 'common.copy.deeper', 'common'])(
    'returns the key %s when there is no text for it',
    (key) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      expect(setup('/').current.t(key)).toBe(key);
    }
  );
});

it('needs a provider', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(() => renderHook(() => useI18n())).toThrow('within an I18nProvider');
});
