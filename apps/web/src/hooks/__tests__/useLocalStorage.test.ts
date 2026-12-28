import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useFavorites } from '../useFavorites';
import { useLocalStorage } from '../useLocalStorage';
import { useRecentTools } from '../useRecentTools';

const stored = (key: string) => JSON.parse(localStorage.getItem(key)!);

/** Another tab wrote to the storage */
function writeElsewhere(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key })));
}

/** The browser refuses to store anything more */
function fillStorage() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError');
  });
}

describe('useLocalStorage', () => {
  const setup = (syncEventName?: string) =>
    renderHook(() => useLocalStorage('k', ['initial'], { syncEventName }))
      .result;

  it('reads the stored value, or uses the initial one without storing it', () => {
    expect(setup().current[0]).toEqual(['initial']);
    expect(localStorage.getItem('k')).toBeNull();
    localStorage.setItem('k', '["saved"]');
    expect(setup().current[0]).toEqual(['saved']);
  });

  it('uses the initial value when the stored one is damaged', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('k', '[oops');
    expect(setup().current[0]).toEqual(['initial']);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('"k"'));
  });

  it('stores values and results of updater functions', () => {
    const result = setup();
    act(() => result.current[1](['a']));
    act(() => result.current[1]((prev) => [...prev, 'b']));
    expect(result.current[0]).toEqual(['a', 'b']);
    expect(stored('k')).toEqual(['a', 'b']);
  });

  it('keeps values in memory and in step when the storage is full', () => {
    const one = setup('k-changed');
    const two = setup('k-changed');
    fillStorage();
    act(() => one.current[1](['a']));
    act(() => one.current[1]((prev) => [...prev, 'b']));
    expect(one.current[0]).toEqual(['a', 'b']);
    expect(two.current[0]).toEqual(['a', 'b']);
    expect(localStorage.getItem('k')).toBeNull();
  });

  it('removes the entry and returns to the initial value', () => {
    localStorage.setItem('k', '["saved"]');
    const result = setup();
    act(() => result.current[2]());
    expect(result.current[0]).toEqual(['initial']);
    expect(localStorage.getItem('k')).toBeNull();
  });

  it('logs when an entry cannot be removed', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = new DOMException('blocked', 'SecurityError');
    const result = setup();
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw failure;
    });
    act(() => result.current[2]());
    expect(log).toHaveBeenCalledWith(expect.stringContaining('"k"'), failure);
  });

  it('follows changes made in another tab', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = setup();
    writeElsewhere('k', '["other tab"]');
    expect(result.current[0]).toEqual(['other tab']);
    writeElsewhere('unrelated', '["x"]');
    expect(result.current[0]).toEqual(['other tab']);
    writeElsewhere('k', '[oops');
    expect(result.current[0]).toEqual(['initial']);
    writeElsewhere('k', '["again"]');
    writeElsewhere('k', null);
    expect(result.current[0]).toEqual(['initial']);
  });

  it('keeps components with the same event name in step', () => {
    vi.useFakeTimers();
    const one = setup('k-changed');
    const two = setup('k-changed');
    act(() => one.current[1](['from one']));
    expect(two.current[0]).toEqual(['from one']);
    act(() => void vi.runAllTimers());
    act(() => two.current[1](['from two']));
    expect(one.current[0]).toEqual(['from two']);
    act(() => void vi.runAllTimers());
    act(() => one.current[2]());
    expect(two.current[0]).toEqual(['initial']);
  });

  it('reads the storage when a sync event carries no value', () => {
    const result = setup('k-changed');
    localStorage.setItem('k', '["fresh"]');
    act(() => void window.dispatchEvent(new Event('k-changed')));
    expect(result.current[0]).toEqual(['fresh']);
  });

  it('stops listening after unmount', () => {
    const { result, unmount } = renderHook(() =>
      useLocalStorage('k', 0, { syncEventName: 'k-changed' })
    );
    unmount();
    localStorage.setItem('k', '5');
    window.dispatchEvent(new StorageEvent('storage', { key: 'k' }));
    window.dispatchEvent(new CustomEvent('k-changed', { detail: 5 }));
    expect(result.current[0]).toBe(0);
  });
});

describe('useFavorites', () => {
  const setup = () => renderHook(() => useFavorites()).result;

  it('adds favorites once and keeps the order they were added in', () => {
    const result = setup();
    act(() => result.current.addFavorite('yaml'));
    act(() => result.current.addFavorite('json'));
    act(() => result.current.addFavorite('yaml'));
    expect(result.current.favorites).toEqual(['yaml', 'json']);
    expect(stored(STORAGE_KEYS.common.favorites)).toEqual(['yaml', 'json']);
    expect(result.current.isFavorite('json')).toBe(true);
    expect(result.current.isFavorite('cron')).toBe(false);
  });

  it('toggles, removes and clears', () => {
    const result = setup();
    act(() => result.current.toggleFavorite('json'));
    act(() => result.current.toggleFavorite('yaml'));
    act(() => result.current.toggleFavorite('json'));
    expect(result.current.favorites).toEqual(['yaml']);
    act(() => result.current.addFavorite('cron'));
    act(() => result.current.removeFavorite('yaml'));
    expect(result.current.favorites).toEqual(['cron']);
    act(() => result.current.clearFavorites());
    expect(stored(STORAGE_KEYS.common.favorites)).toEqual([]);
  });

  it('updates other components on the page', () => {
    const sidebar = setup();
    const header = setup();
    act(() => header.current.toggleFavorite('json'));
    expect(sidebar.current.isFavorite('json')).toBe(true);
  });
});

describe('useRecentTools', () => {
  beforeEach(() => void vi.useFakeTimers({ now: 100 }));

  it('keeps the last three tools, newest first and without duplicates', () => {
    const { result } = renderHook(() => useRecentTools());
    for (const id of ['json', 'yaml', 'json', 'cron', 'diff']) {
      vi.setSystemTime(Date.now() + 1);
      act(() => result.current.addRecentTool(id));
    }
    const expected = [
      { toolId: 'diff', timestamp: 105 },
      { toolId: 'cron', timestamp: 104 },
      { toolId: 'json', timestamp: 103 },
    ];
    expect(result.current.recentTools).toEqual(expected);
    expect(stored(STORAGE_KEYS.common.recentTools)).toEqual(expected);
    act(() => result.current.clearRecentTools());
    expect(result.current.recentTools).toEqual([]);
  });
});
