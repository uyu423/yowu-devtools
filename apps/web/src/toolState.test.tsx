import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { buildShareHash } from '@/lib/shareUrl';
import { blockStorage, fillStorage } from '@/test/brokenStorage';
import { hidePage, leavePage } from '@/test/leavePage';
import '@/test/loadTexts';
import '@/test/loadTools';
import { stubScreen } from '@/test/stubScreen';

/**
 * How a tool keeps the work of the user, seen from outside: only the page, the
 * address and the storage. Cron Parser stands for all tools. It runs as in
 * main.tsx, with StrictMode and the history of the browser.
 */
const KEY = 'yowu-devtools:cron:state';
const DEFAULT = '*/5 * * * *';
const SAVED = '1 1 * * *';
const TYPED = '2 2 * * *';
const SHARED = '3 3 * * *';
const OTHER = '4 4 * * *';

let navigate: ReturnType<typeof useNavigate>;
function Navigator() {
  // eslint-disable-next-line react-hooks/globals
  navigate = useNavigate();
  return null;
}

function open(address = '/cron/') {
  window.history.replaceState(null, '', address);
  return render(
    <StrictMode>
      <ThemeProvider>
        <BrowserRouter>
          <I18nProvider>
            <App />
            <Navigator />
          </I18nProvider>
        </BrowserRouter>
      </ThemeProvider>
    </StrictMode>
  );
}

const save = (expression: string, updatedAt = 1) =>
  localStorage.setItem(
    KEY,
    JSON.stringify({ state: { expression, nextCount: 20 }, updatedAt })
  );
const stored = () => JSON.parse(localStorage.getItem(KEY)!).state;
const shareHash = (expression: string) =>
  buildShareHash({ v: 1, tool: 'cron', state: { expression } });

const field = () =>
  within(screen.getByRole('main')).getByPlaceholderText<HTMLInputElement>(
    DEFAULT
  );
const type = (expression: string) =>
  fireEvent.change(field(), { target: { value: expression } });
const go = (address: string) => act(() => void navigate(address));

/** Counts what is written for the tool */
function countWrites() {
  const write = vi.spyOn(Storage.prototype, 'setItem');
  return () => write.mock.calls.filter(([key]) => key === KEY).length;
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => void toast.dismiss());

describe('opening a tool', () => {
  it('shows the saved work and writes nothing', () => {
    save(SAVED);
    const before = localStorage.getItem(KEY);
    const writes = countWrites();
    const { unmount } = open();
    expect(field().value).toBe(SAVED);
    leavePage();
    unmount();
    expect(writes()).toBe(0);
    expect(localStorage.getItem(KEY)).toBe(before);
  });

  it('prefers a shared link, which replaces the saved work only after a change', () => {
    save(SAVED);
    open(`/cron/${shareHash(SHARED)}`);
    expect(field().value).toBe(SHARED);
    leavePage();
    expect(stored().expression).toBe(SAVED);

    type(TYPED);
    leavePage();
    expect(stored()).toMatchObject({ expression: TYPED, nextCount: 10 });
  });

  it.each(['{oops', '{"version":9,"content":"new"}', 'null'])(
    'leaves %s in the storage, which it cannot read',
    (text) => {
      localStorage.setItem(KEY, text);
      const { unmount } = open();
      expect(field().value).toBe(DEFAULT);
      leavePage();
      unmount();
      expect(localStorage.getItem(KEY)).toBe(text);
    }
  );
});

describe('a change is stored', () => {
  it.each([
    ['the page is left', leavePage],
    ['another tab is shown', hidePage],
    ['another tool is opened', () => go('/uuid/')],
    ['the home page is opened', () => go('/')],
    ['the language changes', () => go('/ko-KR/cron/')],
  ])('when right after typing %s', (_, leave) => {
    save(SAVED);
    open();
    type(TYPED);
    leave();
    expect(stored()).toMatchObject({ expression: TYPED, nextCount: 20 });
  });

  it('when the storage manager opens, and stays deleted', async () => {
    stubScreen(true);
    save(SAVED);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    type(TYPED);
    fireEvent.click(
      screen.getByRole('button', { name: /Local storage manager/ })
    );
    expect(stored().expression).toBe(TYPED);
    localStorage.removeItem(KEY);
    leavePage();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('as the defaults after a reset', () => {
    save(SAVED);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Tool' }));
    expect(field().value).toBe(DEFAULT);
    leavePage();
    expect(stored()).toMatchObject({ expression: DEFAULT, nextCount: 10 });
  });
});

describe('without a usable storage, the work stays for the visit', () => {
  it.each([
    ['blocked', blockStorage],
    ['full', fillStorage],
  ])('when it is %s', (_, breakStorage) => {
    breakStorage();
    open();
    type(TYPED);
    go('/uuid/');
    go('/cron/');
    expect(field().value).toBe(TYPED);
    go('/ja-JP/cron/');
    expect(field().value).toBe(TYPED);
  });

  it('and the user is told', async () => {
    fillStorage();
    open();
    type(TYPED);
    leavePage();
    expect(
      await screen.findByText(/^Your browser could not save this change/)
    ).toBeTruthy();
  });
});

describe('moving inside the app', () => {
  it('brings the work back after another tool', () => {
    open();
    type(TYPED);
    go('/uuid/');
    go('/cron/');
    expect(field().value).toBe(TYPED);
  });

  it('keeps the work when the language changes, also of a shared link', () => {
    save(SAVED);
    open(`/cron/${shareHash(SHARED)}`);
    go(`/ko-KR/cron/${shareHash(SHARED)}`);
    expect(field().value).toBe(SHARED);
    type(TYPED);
    go(`/es-ES/cron/${shareHash(SHARED)}`);
    expect(field().value).toBe(TYPED);
  });

  it('shows with Back and Forward what belongs to the address', async () => {
    open();
    type(TYPED);
    go(`/cron/${shareHash(SHARED)}`);
    expect(field().value).toBe(SHARED);
    act(() => window.history.back());
    await waitFor(() => expect(field().value).toBe(TYPED));
    act(() => window.history.forward());
    await waitFor(() => expect(field().value).toBe(SHARED));
    leavePage();
    expect(stored().expression).toBe(TYPED);
  });

  it('shows the work with Back from another tool', async () => {
    open();
    type(TYPED);
    go('/uuid/');
    act(() => window.history.back());
    await waitFor(() => expect(field().value).toBe(TYPED));
  });
});

describe('two tabs with the same tool', () => {
  const saveInOtherTab = (expression: string) => {
    save(expression, Date.now());
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY })));
  };

  it('do not change what the other one shows', () => {
    save(SAVED);
    open();
    saveInOtherTab(OTHER);
    expect(field().value).toBe(SAVED);
    // Leaving is no change of the user
    leavePage();
    expect(stored().expression).toBe(OTHER);
  });

  it('keep the latest change of the user', () => {
    open();
    type(TYPED);
    leavePage();
    saveInOtherTab(OTHER);
    leavePage();
    expect(stored().expression).toBe(OTHER);
    type(SAVED);
    leavePage();
    expect(stored().expression).toBe(SAVED);
  });

  it('show the latest change when the tool is opened again', () => {
    open();
    type(TYPED);
    go('/uuid/');
    saveInOtherTab(OTHER);
    go('/cron/');
    expect(field().value).toBe(OTHER);
  });
});
