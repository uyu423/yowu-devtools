import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useFavorites } from '../useFavorites';
import { useRecentTools } from '../useRecentTools';

const FAVORITES = STORAGE_KEYS.common.favorites;
const RECENT = STORAGE_KEYS.common.recentTools;
const saved = (key: string) => JSON.parse(localStorage.getItem(key)!);

const damaged = ['null', '{}', '"json"', '5', '[null, 3, {}]', '{oops'];

describe('useFavorites', () => {
  it.each(damaged)('starts empty and stays usable with saved %s', (value) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(FAVORITES, value);
    const { result } = renderHook(() => useFavorites());
    expect(result.current.favorites).toEqual([]);
    expect(result.current.isFavorite('json')).toBe(false);

    act(() => result.current.toggleFavorite('json'));
    expect(result.current.favorites).toEqual(['json']);
    // A list only loses its unusable entries. Anything else may be the data of
    // another version and stays.
    expect(localStorage.getItem(FAVORITES)).toBe(
      value.startsWith('[') ? '["json"]' : value
    );
  });

  it('keeps the usable part of a damaged list', () => {
    localStorage.setItem(FAVORITES, '["json", null, "yaml"]');
    const { result } = renderHook(() => useFavorites());
    expect(result.current.favorites).toEqual(['json', 'yaml']);
  });

  it('adds without repeats, removes and clears', () => {
    const { result } = renderHook(() => useFavorites());
    act(() => result.current.addFavorite('json'));
    act(() => result.current.addFavorite('json'));
    act(() => result.current.addFavorite('yaml'));
    expect(result.current.favorites).toEqual(['json', 'yaml']);
    act(() => result.current.removeFavorite('json'));
    expect(result.current.favorites).toEqual(['yaml']);
    act(() => result.current.clearFavorites());
    expect(saved(FAVORITES)).toEqual([]);
  });

  it('keeps the order they were added in, also after toggling', () => {
    const { result } = renderHook(() => useFavorites());
    for (const id of ['yaml', 'json', 'cron', 'yaml', 'yaml']) {
      act(() => result.current.toggleFavorite(id));
    }
    expect(result.current.favorites).toEqual(['json', 'cron', 'yaml']);
    expect(saved(FAVORITES)).toEqual(['json', 'cron', 'yaml']);
    expect(result.current.isFavorite('json')).toBe(true);
    expect(result.current.isFavorite('diff')).toBe(false);
  });

  it('updates other components on the page', () => {
    const sidebar = renderHook(() => useFavorites()).result;
    const header = renderHook(() => useFavorites()).result;
    act(() => header.current.toggleFavorite('json'));
    expect(sidebar.current.isFavorite('json')).toBe(true);
    act(() => sidebar.current.toggleFavorite('json'));
    expect(header.current.isFavorite('json')).toBe(false);
  });
});

/** Another tab has written to the storage, or cleared it */
function writeElsewhere(key: string, value: string | null) {
  if (value === null) localStorage.clear();
  else localStorage.setItem(key, value);
  const event = new StorageEvent('storage', { key: value === null ? null : key });
  act(() => void window.dispatchEvent(event));
}

describe('favorites in another tab', () => {
  const setup = () => renderHook(() => useFavorites()).result;

  it('are not missed right after a change in this one', () => {
    const result = setup();
    act(() => result.current.toggleFavorite('json'));
    writeElsewhere(FAVORITES, '["json","yaml"]');
    expect(result.current.favorites).toEqual(['json', 'yaml']);
  });

  it('are kept by the next change, even without a message about them', () => {
    const result = setup();
    localStorage.setItem(FAVORITES, '["yaml"]');
    act(() => result.current.toggleFavorite('json'));
    expect(result.current.favorites).toEqual(['yaml', 'json']);
    expect(saved(FAVORITES)).toEqual(['yaml', 'json']);
  });

  it('are gone when the storage is cleared', () => {
    localStorage.setItem(FAVORITES, '["yaml"]');
    const result = setup();
    writeElsewhere(FAVORITES, null);
    expect(result.current.favorites).toEqual([]);
  });
});

describe('useRecentTools', () => {
  it.each(damaged)('starts empty and stays usable with saved %s', (value) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(RECENT, value);
    const { result } = renderHook(() => useRecentTools());
    expect(result.current.recentTools).toEqual([]);

    act(() => result.current.addRecentTool('json'));
    expect(result.current.recentTools).toEqual([
      { toolId: 'json', timestamp: expect.any(Number) },
    ]);
  });

  it('keeps the last three tools, newest first and without duplicates', () => {
    vi.useFakeTimers({ now: 100 });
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
    expect(saved(RECENT)).toEqual(expected);
    act(() => result.current.clearRecentTools());
    expect(result.current.recentTools).toEqual([]);
  });

  it('tells every component on the page about a visited tool', () => {
    const page = renderHook(() => useRecentTools());
    const sidebar = renderHook(() => useRecentTools());
    act(() => page.result.current.addRecentTool('json'));
    act(() => page.result.current.addRecentTool('yaml'));
    expect(
      sidebar.result.current.recentTools.map((tool) => tool.toolId)
    ).toEqual(['yaml', 'json']);

    act(() => sidebar.result.current.clearRecentTools());
    expect(page.result.current.recentTools).toEqual([]);
  });
});
