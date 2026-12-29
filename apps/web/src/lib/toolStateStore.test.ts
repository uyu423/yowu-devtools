import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fillStorage } from '@/test/brokenStorage';
import { hidePage, leavePage } from '@/test/leavePage';
import { onStorageProblem, startNewVisit } from './safeStorage';
import { flushToolStates, getToolStateStore } from './toolStateStore';

const KEY = 'yowu-devtools:json:state';
const START = 1_767_225_600_000;
interface State {
  input: string;
  indent: number;
  body?: { text: string; type: string };
}
const DEFAULTS: State = { input: '', indent: 2 };
const all = { toStored: (state: State) => state };

const store = getToolStateStore<State>('json', DEFAULTS);
const change = (part: Partial<State>, options = all) =>
  store.change((previous) => ({ ...previous, ...part }), options);
const stored = () => JSON.parse(localStorage.getItem(KEY)!);
const saveInOtherTab = (input: string, updatedAt: number) =>
  localStorage.setItem(
    KEY,
    JSON.stringify({ state: { ...DEFAULTS, input }, updatedAt })
  );

let write: ReturnType<typeof vi.spyOn>;
let leave: () => void;
const listener = vi.fn();
const problems = vi.fn();
let stopListening: () => void;

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  listener.mockReset();
  problems.mockReset();
  stopListening = onStorageProblem(problems);
  store.open(DEFAULTS);
  leave = store.subscribe(listener);
  write = vi.spyOn(Storage.prototype, 'setItem');
});
afterEach(() => {
  leave();
  stopListening();
});

describe('a change', () => {
  it('is visible at once and stored when the user pauses', () => {
    change({ input: 'a' });
    expect(store.getState()).toEqual({ input: 'a', indent: 2 });
    expect(listener).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(499);
    expect(localStorage.getItem(KEY)).toBeNull();
    vi.advanceTimersByTime(1);
    // The format of v1.20.1
    expect(localStorage.getItem(KEY)).toBe(
      `{"state":{"input":"a","indent":2},"updatedAt":${START}}`
    );
  });

  it('is written once for quick key strokes, but not later than 2 seconds', () => {
    for (let i = 1; i <= 19; i++) {
      change({ input: 'x'.repeat(i) });
      vi.advanceTimersByTime(100);
    }
    expect(write).not.toHaveBeenCalled();
    change({ input: 'x'.repeat(20) });
    vi.advanceTimersByTime(100);
    expect(write).toHaveBeenCalledOnce();
    expect(stored().state.input).toHaveLength(20);
    vi.advanceTimersByTime(10_000);
    expect(write).toHaveBeenCalledOnce();
  });

  it.each([
    ['the page is left', leavePage],
    ['the page is hidden', hidePage],
    ['the tool is left', () => leave()],
    ['the storage is about to be read', flushToolStates],
  ])('is stored once when %s', (_, act) => {
    change({ input: 'a' });
    act();
    expect(stored().state.input).toBe('a');
    vi.advanceTimersByTime(10_000);
    leavePage();
    expect(write).toHaveBeenCalledOnce();
  });

  it('is stored at once when the tool is not open any more', () => {
    leave();
    change({ input: 'read later' });
    expect(stored().state.input).toBe('read later');
  });

  it('waits while the page becomes visible', () => {
    change({ input: 'a' });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(write).not.toHaveBeenCalled();
  });

  it('listens to the page only until it is stored', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    change({ input: 'a' });
    change({ input: 'ab' });
    expect(add).toHaveBeenCalledExactlyOnceWith('pagehide', expect.anything());
    vi.advanceTimersByTime(500);
    expect(remove).toHaveBeenCalledExactlyOnceWith(...add.mock.calls[0]);
  });
});

it('stores nothing when content is only opened', () => {
  store.open({ input: 'shared', indent: 4 });
  expect(store.getState().input).toBe('shared');
  leavePage();
  leave();
  vi.advanceTimersByTime(10_000);
  expect(write).not.toHaveBeenCalled();
});

describe('another tab', () => {
  it('keeps a later action when an earlier one is still waiting here', () => {
    change({ input: 'here' });
    vi.advanceTimersByTime(100);
    saveInOtherTab('there', START + 50);
    vi.advanceTimersByTime(10_000);
    expect(stored().state.input).toBe('there');
    // The page does not lose what the user sees, and its next action counts
    expect(store.getState().input).toBe('here');
    change({ indent: 4 });
    vi.advanceTimersByTime(500);
    expect(stored().state).toEqual({ input: 'here', indent: 4 });
  });

  it('is replaced by a later action here, with the time of the action', () => {
    saveInOtherTab('there', START - 1);
    change({ input: 'here' });
    vi.advanceTimersByTime(500);
    expect(stored()).toEqual({
      state: { input: 'here', indent: 2 },
      updatedAt: START,
    });
  });

  it('does not block changes with a clock that is ahead', () => {
    saveInOtherTab('there', START + 3_600_000);
    change({ input: 'here' });
    vi.advanceTimersByTime(500);
    expect(stored().state.input).toBe('here');
  });

  it.each(['{oops', '[]', '{"state":{},"updatedAt":"now"}'])(
    'does not block changes with %s',
    (text) => {
      localStorage.setItem(KEY, text);
      change({ input: 'here' });
      leavePage();
      expect(stored().state.input).toBe('here');
    }
  );
});

describe('a text of more than a million characters', () => {
  const large = 'x'.repeat(1_000_001);

  it('is left out, also inside of a field, and reported once', async () => {
    change({ input: large, indent: 4, body: { text: large, type: 'raw' } });
    leavePage();
    expect(stored().state).toEqual({
      input: '',
      indent: 4,
      body: { text: '', type: 'raw' },
    });
    expect(store.getState().input).toBe(large);
    change({ indent: 8 });
    leavePage();
    await Promise.resolve();
    expect(problems.mock.calls).toEqual([['tooLarge']]);
  });

  it('is not reported when the tool says it itself', async () => {
    change({ input: large }, { ...all, isLargeTextNoted: true } as typeof all);
    leavePage();
    await Promise.resolve();
    expect(problems).not.toHaveBeenCalled();
  });

  it('is stored up to the limit', async () => {
    change({ input: 'x'.repeat(1_000_000) });
    leavePage();
    expect(stored().state.input).toHaveLength(1_000_000);
    expect(store.readLarge()).toBeNull();
    await Promise.resolve();
    expect(problems).not.toHaveBeenCalled();
  });

  it('is still there for this page, until something else is stored', () => {
    change({ input: large });
    leavePage();
    expect(store.readLarge()?.input).toBe(large);
    saveInOtherTab('there', START + 1);
    expect(store.readLarge()).toBeNull();
  });

  it('is still there without a usable storage', () => {
    fillStorage();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    change({ input: large });
    leavePage();
    expect(store.readLarge()?.input).toBe(large);
    startNewVisit();
    expect(store.readLarge()).toBeNull();
  });
});

it('keeps responses and files out of the storage', () => {
  change(
    { input: 'a', body: { text: 'response', type: 'raw' } },
    { toStored: ({ input, indent }) => ({ input, indent }) }
  );
  leavePage();
  expect(stored().state).toEqual({ input: 'a', indent: 2 });
  expect(store.getState().body?.text).toBe('response');
});
