import { act, cleanup, renderHook } from '@testing-library/react';
import { compressToEncodedURIComponent } from 'lz-string';
import type { ReactNode } from 'react';
import {
  MemoryRouter,
  useLocation,
  useNavigate,
  type InitialEntry,
} from 'react-router-dom';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { enUS } from '@/i18n';
import { trackToolUse } from '@/lib/analytics';
import {
  buildShareHash,
  decodeSharePayload,
  readSharePayload,
} from '@/lib/shareUrl';
import { readStoredTool } from '@/test/leavePage';
import '@/test/loadTexts';
import { useI18n } from '../useI18nHooks';
import { useToolState } from '../useToolState';

vi.mock('@/lib/analytics', () => ({ trackToolUse: vi.fn() }));

const KEY = 'yowu-devtools:json:state';
const DEFAULTS = { input: '', indent: 2, view: { open: true } };
type State = typeof DEFAULTS;
type Options = Parameters<typeof useToolState<State>>[2];

const sharedHash = (state: object, tool = 'json') =>
  buildShareHash({ v: 1, tool, state });
const sharedState = (state: object, tool?: string) => ({
  sharedPayload: sharedHash(state, tool).slice('#d='.length),
});
const store = (state: unknown) =>
  localStorage.setItem(KEY, JSON.stringify({ state, updatedAt: 1 }));
const stored = () => readStoredTool('json');

function setup(entry: InitialEntry = '/json/', options?: Options) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[entry]}>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
  const { result } = renderHook(
    () => ({
      ...useToolState('json', DEFAULTS, options),
      navigate: useNavigate(),
      location: useLocation(),
      setLocale: useI18n().setLocale,
    }),
    { wrapper }
  );
  return result;
}

const decodeUrl = (url: string) =>
  decodeSharePayload(readSharePayload(new URL(url))!, 'json');

function stubNavigator(name: 'clipboard' | 'share', value: unknown) {
  Object.defineProperty(navigator, name, { configurable: true, value });
}

beforeEach(() => {
  vi.mocked(trackToolUse).mockClear();
  vi.spyOn(toast, 'success').mockReturnValue(1);
  vi.spyOn(toast, 'error').mockReturnValue(1);
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard');
  Reflect.deleteProperty(navigator, 'share');
});

/** The browser refuses to store anything more */
function fillStorage() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError');
  });
}

describe('storedStateFilter', () => {
  it('limits what is stored, not what is used', () => {
    const storedStateFilter = (state: State) => ({ ...state, input: '' });
    const result = setup('/json/', { storedStateFilter });
    act(() => result.current.updateState({ input: 'large', indent: 4 }));
    expect(result.current.state).toMatchObject({ input: 'large', indent: 4 });
    expect(stored().state).toEqual({ ...DEFAULTS, indent: 4 });
  });
});

describe('a text that is too large to be stored', () => {
  const large = 'x'.repeat(1_000_001);

  it('is there again after another tool, but not after a reload', () => {
    store({ input: 'saved', indent: 4 });
    const result = setup();
    act(() => result.current.updateState({ input: large }));
    expect(stored().state).toEqual({ ...DEFAULTS, input: '', indent: 4 });
    cleanup();
    expect(setup().current.state).toEqual({ ...DEFAULTS, input: large, indent: 4 });
    cleanup();
    // The same text again, as another page would find it
    store({ input: '', indent: 4 });
    expect(setup().current.state.input).toBe('');
  });

  it('is read if an earlier version has stored it', () => {
    store({ input: large });
    expect(setup().current.state.input).toBe(large);
  });
});

describe('initial state', () => {
  it('starts with the defaults and stores nothing until something changes', () => {
    expect(setup().current.state).toEqual(DEFAULTS);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('completes stored state with defaults for new fields', () => {
    store({ input: 'saved' });
    expect(setup().current.state).toEqual({ ...DEFAULTS, input: 'saved' });
  });

  it.each(['{broken', 'null', '{"updatedAt":1}'])(
    'ignores the damaged stored value %s',
    (raw) => {
      localStorage.setItem(KEY, raw);
      expect(setup().current.state).toEqual(DEFAULTS);
    }
  );

  it.each([
    ['fragment', { pathname: '/json/', hash: sharedHash({ input: 'shared' }) }],
    [
      'router state',
      { pathname: '/json/', state: sharedState({ input: 'shared' }) },
    ],
  ])('prefers a link shared in the %s over stored state', (_, entry) => {
    store({ input: 'saved', indent: 4 });
    expect(setup(entry).current.state).toEqual({ ...DEFAULTS, input: 'shared' });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('prefers state from another tool over a shared link and stored state', () => {
    store({ input: 'saved' });
    const result = setup({
      pathname: '/json/',
      hash: sharedHash({ input: 'shared' }),
      state: { tool: 'json', input: 'sent' },
    });
    expect(result.current.state).toEqual({ ...DEFAULTS, input: 'sent' });
  });

  it('accepts router state that names no tool', () => {
    store({ input: 'saved' });
    expect(
      setup({ pathname: '/json/', state: { input: 'sent' } }).current.state
    ).toEqual({ ...DEFAULTS, input: 'sent' });
  });

  it.each([
    ['meant for another tool', { tool: 'yaml', input: 'sent' }],
    ['empty', {}],
    ['not an object', 'text'],
  ])('falls back to stored state when router state is %s', (_, state) => {
    store({ input: 'saved' });
    expect(setup({ pathname: '/json/', state }).current.state.input).toBe(
      'saved'
    );
  });

  it.each([
    ['broken', '#d=%%%'],
    ['cut off', `#d=${compressToEncodedURIComponent('{"tool":"json",')}`],
    ['made for another tool', sharedHash({ input: 'x' }, 'yaml')],
  ])('reports a shared link that is %s and keeps the stored state', (_, hash) => {
    store({ input: 'saved' });
    const result = setup({ pathname: '/json/', hash });
    expect(result.current.state.input).toBe('saved');
    expect(toast.error).toHaveBeenCalledWith(
      enUS.common.sharedUrlInvalid,
      expect.anything()
    );
  });

  it('works in browsers without structuredClone', () => {
    vi.stubGlobal('structuredClone', undefined);
    const { state } = setup().current;
    expect(state).toEqual(DEFAULTS);
    expect(state.view).not.toBe(DEFAULTS.view);
  });
});

describe('navigation while the tool is open', () => {
  it('loads a shared link opened within the page', () => {
    const result = setup();
    act(() => void result.current.navigate(`/json/${sharedHash({ indent: 8 })}`));
    expect(result.current.state).toEqual({ ...DEFAULTS, indent: 8 });
  });

  it.each([{ tool: 'json', input: 'sent' }, { input: 'sent' }])(
    'loads router state %j once and removes it from the history entry',
    (state) => {
      const result = setup();
      window.history.replaceState({ usr: state }, '');
      act(() => void result.current.navigate('/json/?x=1', { state }));
      expect(result.current.state).toEqual({ ...DEFAULTS, input: 'sent' });
      expect(window.history.state).toEqual({});
      expect(window.location.search).toBe('?x=1');
    }
  );
});

describe('opening more content in the same tool', () => {
  it('loads every new router state, even an equal one after edits', () => {
    const result = setup();
    const send = (input: string) =>
      act(() => void result.current.navigate('/json/', { state: { tool: 'json', input } }));
    send('one');
    send('two');
    expect(result.current.state.input).toBe('two');
    act(() => result.current.updateState({ input: 'edited' }));
    send('two');
    expect(result.current.state.input).toBe('two');
  });

  it('returns to the saved state when the shared link is left', () => {
    store({ input: 'saved' });
    const result = setup(`/json/${sharedHash({ input: 'shared' })}`);
    act(() => void result.current.navigate('/json/'));
    expect(result.current.state.input).toBe('saved');
  });

  it('keeps edits of shared content when the shared link is left', () => {
    const result = setup(`/json/${sharedHash({ input: 'shared' })}`);
    fillStorage();
    act(() => result.current.updateState({ input: 'edited' }));
    act(() => void result.current.navigate('/json/'));
    expect(result.current.state.input).toBe('edited');
  });

  it('keeps the state when a link opened within the page is broken', () => {
    store({ input: 'saved' });
    const result = setup();
    act(() => void result.current.navigate('/json/#d=%%%'));
    expect(result.current.state.input).toBe('saved');
    expect(toast.error).toHaveBeenCalledOnce();
    act(() => result.current.setLocale('ko-KR'));
    expect(toast.error).toHaveBeenCalledOnce();
  });
});

describe('language switch', () => {
  it.each([
    ['fragment', { hash: sharedHash({ input: 'shared' }) }],
    ['router state', { state: sharedState({ input: 'shared' }) }],
    ['another tool', { state: { tool: 'json', input: 'shared' } }],
  ])('keeps content opened from the %s, and later edits', (_, opened) => {
    store({ input: 'saved' });
    const result = setup({ pathname: '/json/', ...opened });
    act(() => result.current.setLocale('ko-KR'));
    expect(result.current.location.pathname).toBe('/ko-KR/json/');
    expect(result.current.state.input).toBe('shared');
    act(() => result.current.updateState({ input: 'edited' }));
    act(() => result.current.setLocale('ja-JP'));
    expect(result.current.state.input).toBe('edited');
    expect(stored().state.input).toBe('edited');
  });

  it('loads other content that comes with another language', () => {
    const result = setup({ pathname: '/json/', state: { input: 'one' } });
    act(
      () => void result.current.navigate('/ko-KR/json/', { state: { input: 'two' } })
    );
    expect(result.current.state.input).toBe('two');
  });

  it('removes router state from the history entry again', () => {
    const state = { tool: 'json', input: 'sent' };
    const result = setup({ pathname: '/json/', state });
    window.history.replaceState({ usr: state }, '');
    act(() => result.current.setLocale('ko-KR'));
    expect(window.history.state).toEqual({});
  });
});

describe('changes', () => {
  it('keeps edits in memory when the storage is full', () => {
    store({ input: 'saved' });
    const result = setup();
    fillStorage();
    act(() => result.current.updateState({ input: 'a' }));
    act(() => result.current.updateState({ indent: 4 }));
    act(() => result.current.setLocale('ko-KR'));
    expect(result.current.state).toEqual({ ...DEFAULTS, input: 'a', indent: 4 });
    expect(stored().state.input).toBe('saved');
  });


  it('stores every change under the key of the tool', () => {
    vi.useFakeTimers({ now: 1234 });
    const result = setup();
    act(() => result.current.updateState({ input: 'a' }));
    expect(stored()).toEqual({
      state: { ...DEFAULTS, input: 'a' },
      updatedAt: 1234,
    });
    act(() =>
      result.current.setState((prev) => ({ ...prev, indent: prev.indent + 2 }))
    );
    expect(result.current.state).toEqual({ ...DEFAULTS, input: 'a', indent: 4 });
    act(() => result.current.setState({ ...DEFAULTS, input: 'b' }));
    expect(stored().state).toEqual({ ...DEFAULTS, input: 'b' });
  });

  it('applies several updates made at once', () => {
    const result = setup();
    act(() => {
      result.current.updateState({ input: 'a' });
      result.current.updateState({ indent: 4 });
    });
    expect(stored().state).toEqual({ ...DEFAULTS, input: 'a', indent: 4 });
  });

  it('counts tool use on changes, without the content', () => {
    const result = setup();
    expect(trackToolUse).not.toHaveBeenCalled();
    act(() => result.current.updateState({ input: 'secret' }));
    expect(trackToolUse).toHaveBeenCalledExactlyOnceWith('json');
  });

  it('resets to a fresh copy of the defaults and stores it', () => {
    store({ input: 'saved', view: { open: false } });
    const result = setup();
    act(() => result.current.resetState());
    expect(result.current.state).toEqual(DEFAULTS);
    expect(result.current.state.view).not.toBe(DEFAULTS.view);
    expect(stored().state).toEqual(DEFAULTS);
  });
});

describe('sharing', () => {
  const onlyInput: Options = { shareStateFilter: ({ input }) => ({ input }) };

  it('builds a link that keeps the state out of path and query', () => {
    store({ input: '한글 & more' });
    const url = new URL(setup('/json/?x=1').current.generateShareUrl());
    expect(url.origin + url.pathname + url.search).toBe(
      `${window.location.origin}/json/`
    );
    expect(decodeUrl(url.href)).toEqual({ ...DEFAULTS, input: '한글 & more' });
  });

  it('shares only the fields the tool selected and lists the others', () => {
    store({ input: 'a' });
    const { generateShareUrl, getShareStateInfo } = setup('/json/', onlyInput)
      .current;
    expect(decodeUrl(generateShareUrl())).toEqual({ input: 'a' });
    expect(getShareStateInfo()).toEqual({
      includedFields: ['input'],
      excludedFields: ['indent', 'view'],
      stateToShare: { input: 'a' },
      urlLength: generateShareUrl().length,
      maxUrlLength: 8000,
      isUrlTooLong: false,
    });
  });

  it('includes every field without a filter and flags long links', () => {
    // Pseudo-random text, so that compression cannot shorten it much
    let seed = 1;
    const input = Array.from({ length: 9000 }, () => {
      seed = (seed * 48271) % 2147483647;
      return String.fromCharCode(33 + (seed % 90));
    }).join('');
    store({ input });
    const info = setup().current.getShareStateInfo();
    expect(info.includedFields).toEqual(['input', 'indent', 'view']);
    expect(info.excludedFields).toEqual([]);
    expect(info.urlLength).toBeGreaterThan(8000);
    expect(info.isUrlTooLong).toBe(true);
  });

  it('copies the link', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator('clipboard', { writeText });
    const { copyShareLink, generateShareUrl } = setup().current;
    expect(await copyShareLink()).toBe(generateShareUrl());
    expect(writeText).toHaveBeenCalledExactlyOnceWith(generateShareUrl());
    expect(toast.success).toHaveBeenCalledWith(enUS.common.shareLinkCopied);
  });

  it('reports when there is no clipboard', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { copyShareLink, shareViaWebShare } = setup().current;
    expect(await copyShareLink()).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(enUS.common.unableToCopyShareLink);
    expect(await shareViaWebShare()).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(enUS.common.unableToShare);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('reports when the link cannot be copied', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    stubNavigator('clipboard', {
      writeText: vi.fn().mockRejectedValue(new Error('denied')),
    });
    expect(await setup().current.copyShareLink()).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(enUS.common.unableToCopyShareLink);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('opens the share sheet with the tool name and the link', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator('share', share);
    const { shareViaWebShare, generateShareUrl } = setup().current;
    expect(await shareViaWebShare()).toBe(generateShareUrl());
    const { title, text } = share.mock.calls[0][0];
    expect(title).toContain('JSON');
    expect(text.endsWith(generateShareUrl())).toBe(true);
    expect(toast.success).toHaveBeenCalledWith(enUS.common.sharedSuccessfully);
  });

  it('copies the link when there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator('clipboard', { writeText });
    const { shareViaWebShare, generateShareUrl } = setup().current;
    expect(await shareViaWebShare()).toBe(generateShareUrl());
    expect(writeText).toHaveBeenCalledExactlyOnceWith(generateShareUrl());
    expect(toast.success).toHaveBeenCalledWith(enUS.common.shareLinkCopied);
  });

  it('stays silent when the user closes the share sheet', async () => {
    stubNavigator(
      'share',
      vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError'))
    );
    expect(await setup().current.shareViaWebShare()).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('reports when sharing fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    stubNavigator('share', vi.fn().mockRejectedValue(new Error('no target')));
    expect(await setup().current.shareViaWebShare()).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(enUS.common.unableToShare);
  });
});
