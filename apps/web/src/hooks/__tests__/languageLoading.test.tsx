import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { I18N } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import { LOCALE_STORAGE_KEY } from '@/lib/constants';
import { loadFirstTexts, textLoader } from '@/lib/textLoader';
import { useI18n } from '../useI18nHooks';

// Texts stay loaded, so each test uses languages of its own. The tests below
// run in this order.
const files = vi.hoisted(() => ({
  fetchTexts: vi.fn<(locale: string) => Promise<unknown>>(),
}));
vi.mock('@/lib/chunkLoader', async (importOriginal) => {
  const { createChunkLoader } =
    await importOriginal<typeof import('@/lib/chunkLoader')>();
  return {
    createChunkLoader: (name: string) =>
      createChunkLoader(name, files.fetchTexts),
  };
});

const missing = new TypeError('Failed to fetch dynamically imported module');
const reload = vi.fn();
const waitForRetry = () => act(() => vi.advanceTimersByTimeAsync(5000));

/** Fetches wait until they are answered here */
function answerByHand() {
  const answers = new Map<string, () => void>();
  files.fetchTexts.mockImplementation(
    (locale) =>
      new Promise((resolve) =>
        answers.set(locale, () => resolve(I18N[locale as LocaleCode]))
      )
  );
  return (locale: LocaleCode) => act(async () => answers.get(locale)!());
}

beforeEach(() => {
  vi.useFakeTimers();
  reload.mockReset();
  vi.stubGlobal('location', { pathname: '/', reload });
  vi.stubGlobal('fetch', vi.fn(async () => new Response('page')));
  vi.spyOn(toast, 'error').mockReturnValue(1);
  files.fetchTexts.mockReset().mockRejectedValue(missing);
});

describe('the first texts', () => {
  const root = document.documentElement;

  it('are missing altogether: reloads once, then shows the static page', async () => {
    root.setAttribute('data-js', '');
    const first = loadFirstTexts('ko-KR');
    await waitForRetry();
    expect(await first).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
    expect(root.hasAttribute('data-js')).toBe(true);

    const second = loadFirstTexts('ko-KR');
    await waitForRetry();
    expect(await second).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
    expect(root.hasAttribute('data-js')).toBe(false);
  });

  it('are English when the others are still missing after a reload', async () => {
    files.fetchTexts.mockImplementation(async (locale) => {
      if (locale !== 'en-US') throw missing;
      return I18N['en-US'];
    });
    void loadFirstTexts('ko-KR');
    await waitForRetry();
    expect(reload).toHaveBeenCalledOnce();
    expect(textLoader.get('en-US')).toBeUndefined();

    const canStart = loadFirstTexts('ko-KR');
    await waitForRetry();
    expect(await canStart).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(textLoader.get('en-US')).toEqual(I18N['en-US']);
  });
});

/** A page with something the user has entered */
function Page() {
  const { t, locale } = useI18n();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <LanguageSelector />
      <input aria-label="input" />
      <p data-testid="shown">{`${pathname} ${locale} ${t('common.copy')}`}</p>
      <button onClick={() => navigate('/ko-KR/json/')}>address</button>
    </>
  );
}

function openPage(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <Page />
      </I18nProvider>
    </MemoryRouter>
  );
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'mine' } });
}
const shown = () => screen.getByTestId('shown').textContent;
const option = (current: string, name: string) => {
  if (!screen.queryByRole('option', { name })) {
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`${current}$`) }));
  }
  return screen.getByRole('option', { name });
};
const input = () => screen.getByRole<HTMLInputElement>('textbox').value;

describe('another language', () => {
  it('is shown when its texts are there, and the last choice wins', async () => {
    const answer = answerByHand();
    openPage('/json/');
    fireEvent.click(option('English', '日本語'));
    fireEvent.click(option('English', 'Español'));
    expect(shown()).toBe('/json/ en-US Copy');
    expect(document.documentElement.lang).toBe('en-US');

    await answer('es-ES');
    expect(shown()).toBe('/es-ES/json/ es-ES Copiar');
    expect(document.documentElement.lang).toBe('es-ES');
    await answer('ja-JP');
    expect(shown()).toBe('/es-ES/json/ es-ES Copiar');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('es-ES');

    // Loaded in the meantime, so without waiting
    fireEvent.click(option('Español', '日本語'));
    expect(shown()).toBe('/ja-JP/json/ ja-JP コピー');
    expect(input()).toBe('mine');
  });

  it('from the address leaves the page as it is when it is missing', async () => {
    openPage('/json/');
    fireEvent.click(screen.getByRole('button', { name: 'address' }));
    await waitForRetry();
    expect(shown()).toBe('/ko-KR/json/ en-US Copy');
    expect(document.documentElement.lang).toBe('en-US');
    expect(input()).toBe('mine');
    expect(reload).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      I18N['en-US'].common.languageLoadFailed,
      expect.anything()
    );
    fireEvent.click(option('English', 'English'));
    expect(shown()).toBe('/json/ en-US Copy');
  });

  it('is not chosen by going back to the current one while it loads', async () => {
    const answer = answerByHand();
    openPage('/json/');
    fireEvent.click(option('English', '한국어'));
    fireEvent.click(option('English', 'English'));
    await answer('ko-KR');
    expect(shown()).toBe('/json/ en-US Copy');
  });

  it('keeps the page and the input when it cannot be loaded', async () => {
    openPage('/es-ES/json/');
    fireEvent.click(option('Español', '中文'));
    await waitForRetry();
    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      I18N['es-ES'].common.languageLoadFailed,
      expect.anything()
    );
    expect(shown()).toBe('/es-ES/json/ es-ES Copiar');
    expect(input()).toBe('mine');
    expect(reload).not.toHaveBeenCalled();

    // Pointing at it loads it, so the click need not wait
    files.fetchTexts.mockResolvedValue(I18N['zh-CN']);
    fireEvent.pointerEnter(option('Español', '中文'));
    await act(() => vi.advanceTimersByTimeAsync(0));
    fireEvent.click(option('Español', '中文'));
    expect(shown()).toBe('/zh-CN/json/ zh-CN 复制');
  });
});
