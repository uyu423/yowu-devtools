import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { safeLocalStorage } from '@/lib/safeStorage';
import type { StoredFormat } from '@/lib/storedValue';
import { blockStorage, fillStorage } from '@/test/brokenStorage';
import { useSaveSize, useStoredValue } from '../useStoredValue';

const KEY = 'yowu-devtools:test:list';
const LIST: StoredFormat<string[]> = {
  key: KEY,
  empty: [],
  parse: (data) => {
    const { version, items } = data as { version: number; items: string[] };
    return version === 1 ? items : null;
  },
  toJson: (items) => ({ version: 1, items }),
};
const store = (...items: string[]) =>
  localStorage.setItem(KEY, JSON.stringify({ version: 1, items }));
const stored = () => JSON.parse(localStorage.getItem(KEY)!);
const setup = () => renderHook(() => useStoredValue(LIST)).result;
type Hook = ReturnType<typeof setup>;
const add = (hook: Hook, item: string) =>
  act(() => hook.current[1]((items) => [...items, item]));
const fromOtherTab = (key: string | null) =>
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key })));

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('useStoredValue', () => {
  it('writes nothing until there is a change', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const hook = setup();
    expect(hook.current[0]).toEqual([]);
    expect(write).not.toHaveBeenCalled();
    add(hook, 'a');
    expect(hook.current[0]).toEqual(['a']);
    expect(stored()).toEqual({ version: 1, items: ['a'] });
  });

  it('starts a change from what another tab has stored', () => {
    store('a', 'b');
    const hook = setup();
    store('b', 'c');
    add(hook, 'd');
    expect(hook.current[0]).toEqual(['b', 'c', 'd']);
    expect(stored().items).toEqual(['b', 'c', 'd']);
  });

  it('shows changes of another tab, also when it clears the storage', () => {
    const hook = setup();
    store('a');
    fromOtherTab('something else');
    expect(hook.current[0]).toEqual([]);
    fromOtherTab(KEY);
    expect(hook.current[0]).toEqual(['a']);
    localStorage.clear();
    fromOtherTab(null);
    expect(hook.current[0]).toEqual([]);
  });

  it.each(['{"version":2,"items":["a"]}', '{oops', 'null'])(
    'keeps %s and collects changes in memory',
    (raw) => {
      localStorage.setItem(KEY, raw);
      const hook = setup();
      add(hook, 'x');
      add(hook, 'y');
      expect(hook.current[0]).toEqual(['x', 'y']);
      expect(localStorage.getItem(KEY)).toBe(raw);
      // Also when the tool is opened again during this visit
      expect(setup().current[0]).toEqual(['x', 'y']);
    }
  );

  it('works in memory when the storage is blocked', () => {
    blockStorage();
    const hook = setup();
    add(hook, 'x');
    add(hook, 'y');
    expect(hook.current[0]).toEqual(['x', 'y']);
    expect(setup().current[0]).toEqual(['x', 'y']);
  });

  it.each([
    ['is stored', () => {}],
    ['cannot be stored', fillStorage],
  ])('keeps all components in step when it %s', (_, prepare) => {
    const one = setup();
    const two = setup();
    prepare();
    add(one, 'x');
    add(two, 'y');
    expect(one.current[0]).toEqual(['x', 'y']);
    expect(two.current[0]).toBe(one.current[0]);
  });

  it('is empty again when the entry is deleted or damaged', () => {
    store('a');
    const hook = setup();
    act(() => safeLocalStorage.remove(KEY));
    expect(hook.current[0]).toEqual([]);
    store('b');
    fromOtherTab(KEY);
    expect(hook.current[0]).toEqual(['b']);
    localStorage.setItem(KEY, '{oops');
    fromOtherTab(KEY);
    expect(hook.current[0]).toEqual([]);
  });

  it('listens to other tabs only while it is shown', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const ofStorage = (calls: unknown[][]) =>
      calls.filter(([type]) => type === 'storage');
    const { unmount } = renderHook(() => useStoredValue(LIST));
    const other = renderHook(() => useStoredValue(LIST));
    expect(ofStorage(add.mock.calls)).toHaveLength(1);
    unmount();
    expect(ofStorage(remove.mock.calls)).toHaveLength(0);
    other.unmount();
    expect(ofStorage(remove.mock.calls)).toEqual(ofStorage(add.mock.calls));

    // What changed without a listener is there when it is shown again
    store('later');
    expect(setup().current[0]).toEqual(['later']);
  });
});

describe('useSaveSize', () => {
  const open = (key: string | undefined, size: number) =>
    renderHook((props: { size: number }) => useSaveSize(key, props.size), {
      initialProps: { size },
    });

  it('stores a size only after it has changed', () => {
    const { rerender } = open(KEY, 300);
    expect(localStorage.getItem(KEY)).toBeNull();
    rerender({ size: 340 });
    expect(localStorage.getItem(KEY)).toBe('340');
    rerender({ size: 300 });
    expect(localStorage.getItem(KEY)).toBe('300');
  });

  it('stores nothing for a panel without a key', () => {
    open(undefined, 300).rerender({ size: 340 });
    expect(localStorage).toHaveLength(0);
  });
});
