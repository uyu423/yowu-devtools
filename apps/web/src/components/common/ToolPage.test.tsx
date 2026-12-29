import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { SESSION_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';

// A loaded tool stays loaded, so each test uses tools of its own
const load = vi.hoisted(() =>
  vi.fn<(id: string) => Promise<{ Component: () => React.ReactNode }>>()
);
vi.mock('@/tools', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/tools')>();
  original.tools.forEach((tool) => (tool.load = () => load(tool.id)));
  return original;
});

const reload = vi.fn();
const missing = new TypeError('Failed to fetch dynamically imported module');
const fakeTool = (name: string) => ({
  Component: () => <input aria-label={name} />,
});
const page = () => within(screen.getByRole('main'));
const requested = () => load.mock.calls.map(([id]) => id);
/** Lets the second attempt and everything after it happen */
const waitForRetry = () => act(() => vi.advanceTimersByTimeAsync(5000));

beforeEach(() => {
  load.mockReset();
  reload.mockReset();
  // Neither texts below the tools nor the check for a reload
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(missing));
});

/** The page is there again after a reload */
function allowReload() {
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { controller: {} },
  });
  return () => Reflect.deleteProperty(navigator, 'serviceWorker');
}

describe('while a tool loads', () => {
  it('shows its heading and then the tool', async () => {
    let finish!: (tool: ReturnType<typeof fakeTool>) => void;
    load.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderApp(<App />, '/ko-KR/url/');
    const heading = page().getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('URL 인코딩 디코딩 변환기');
    expect(document.title).toBe("URL 인코딩 디코딩 변환기 | Yowu's DevTools");
    expect(page().getByRole('status').textContent).toBe('로딩 중');
    expect(heading.closest('[aria-busy="true"]')).not.toBeNull();

    await act(async () => finish(fakeTool('url')));
    expect(page().getByRole('textbox', { name: 'url' })).toBeTruthy();
    expect(page().queryByRole('status')).toBeNull();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    expect(requested()).toEqual(['url']);
  });

  it('shows the last one opened, in whatever order they arrive', async () => {
    const finish = new Map<string, () => void>();
    load.mockImplementation(
      (id) =>
        new Promise((resolve) =>
          finish.set(id, () => resolve(fakeTool(id)))
        )
    );
    const { user } = renderApp(<App />, '/base64/');
    await user.click(
      within(screen.getByRole('navigation')).getByText('Time Converter')
    );
    await act(async () => finish.get('time')!());
    await act(async () => finish.get('base64')!());
    expect(page().getAllByRole('textbox')).toEqual([
      page().getByRole('textbox', { name: 'time' }),
    ]);
  });
});

describe('when a tool cannot be loaded', () => {
  it('reloads once and then offers to try again', async () => {
    vi.useFakeTimers();
    const undo = allowReload();
    const { pathname, href } = window.location;
    vi.stubGlobal('location', { pathname, href, reload });
    load.mockRejectedValue(missing);
    try {
      const first = renderApp(<App />, '/yaml/');
      await waitForRetry();
      expect(requested()).toEqual(['yaml', 'yaml']);
      expect(reload).toHaveBeenCalledOnce();
      expect(page().queryByRole('alert')).toBeNull();

      // After the reload
      first.unmount();
      renderApp(<App />, '/yaml/');
      await waitForRetry();
      expect(reload).toHaveBeenCalledOnce();
      expect(page().getByRole('alert').textContent).toContain(
        'This tool could not be loaded.'
      );
      expect(document.querySelector('[aria-busy="true"]')).toBeNull();

      const tryAgain = () =>
        fireEvent.click(page().getByRole('button', { name: 'Try again' }));
      tryAgain();
      expect(page().queryByRole('alert')).toBeNull();
      await waitForRetry();
      expect(page().getByRole('alert')).toBeTruthy();
      expect(reload).toHaveBeenCalledOnce();

      fireEvent.click(page().getByRole('button', { name: 'Reload page' }));
      expect(reload).toHaveBeenCalledTimes(2);

      load.mockResolvedValue(fakeTool('yaml'));
      tryAgain();
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(page().getByRole('textbox', { name: 'yaml' })).toBeTruthy();
      expect(sessionStorage.getItem(SESSION_KEYS.chunkReload)).toBeNull();
    } finally {
      undo();
    }
  });

  it('never reloads another page the user has opened since', async () => {
    vi.useFakeTimers();
    const undo = allowReload();
    const { pathname, href } = window.location;
    vi.stubGlobal('location', { pathname, href, reload });
    load.mockImplementation(async (id) => {
      if (id === 'cron') throw missing;
      return fakeTool(id);
    });
    try {
      renderApp(<App />, '/cron/');
      fireEvent.click(
        within(screen.getByRole('navigation')).getByText('Text Diff')
      );
      await act(() => vi.advanceTimersByTimeAsync(0));
      const input = page().getByRole<HTMLInputElement>('textbox', {
        name: 'diff',
      });
      fireEvent.change(input, { target: { value: 'unsaved' } });
      await waitForRetry();
      expect(requested().filter((id) => id === 'cron')).toHaveLength(2);
      expect(reload).not.toHaveBeenCalled();
      expect(page().getByRole('textbox')).toBe(input);
      expect(input.value).toBe('unsaved');
    } finally {
      undo();
    }
  });
});

describe('links to a tool', () => {
  it('load it on hover and on focus, and a failure does not matter', async () => {
    load.mockImplementation(async (id) => fakeTool(id));
    const { user } = renderApp(<App />, '/');
    expect(requested()).toEqual([]);
    const sidebar = within(screen.getByRole('navigation'));
    await user.hover(sidebar.getByText('Hash Generator'));
    expect(requested()).toEqual(['hash']);
    act(() => sidebar.getByText('Regex Tester').closest('a')!.focus());
    expect(requested()).toEqual(['hash', 'regex']);
    await user.hover(page().getByText('UUID Generator'));
    expect(requested()).toEqual(['hash', 'regex', 'uuid']);

    await user.click(sidebar.getByText('Hash Generator'));
    await waitFor(() =>
      expect(page().getByRole('textbox', { name: 'hash' })).toBeTruthy()
    );
    expect(requested()).toEqual(['hash', 'regex', 'uuid']);
  });
});
