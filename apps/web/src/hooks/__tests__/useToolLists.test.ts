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

  it('tells every component on the page about a visited tool', async () => {
    const page = renderHook(() => useRecentTools());
    const sidebar = renderHook(() => useRecentTools());
    act(() => page.result.current.addRecentTool('json'));
    act(() => page.result.current.addRecentTool('yaml'));
    expect(
      sidebar.result.current.recentTools.map((tool) => tool.toolId)
    ).toEqual(['yaml', 'json']);

    // An instance ignores events for a moment after its own update
    await new Promise((resolve) => setTimeout(resolve));
    act(() => sidebar.result.current.clearRecentTools());
    expect(page.result.current.recentTools).toEqual([]);
  });
});
