/**
 * useApiHistory - Hook for managing API request history and favorites
 */

import { useCallback } from 'react';
import type { HistoryItem, ApiTesterState } from '../types';
import { buildUrlWithParams, generateId, getBaseUrl } from '../utils';
import { useStoredValue } from '@/hooks/useStoredValue';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { loadStored, storedTextSet, type StoredFormat } from '@/lib/storedValue';

/** Limit for requests without a star; starred ones are always kept */
const MAX_HISTORY_ITEMS = 30;

interface UseApiHistoryReturn {
  /** History items (most recent first) */
  history: HistoryItem[];
  /** Favorite item IDs */
  favorites: Set<string>;
  /** Add a new history item */
  addHistory: (
    state: ApiTesterState,
    response?: { status?: number; statusText?: string; timingMs?: number }
  ) => HistoryItem;
  /** Remove a history item */
  removeHistory: (id: string) => void;
  /** Clear all history */
  clearHistory: () => void;
  /** Toggle favorite status */
  toggleFavorite: (id: string) => void;
  /** Check if item is favorited */
  isFavorite: (id: string) => boolean;
  /** Rename a history item */
  renameHistory: (id: string, name: string) => void;
  /** Get history item by ID */
  getHistoryItem: (id: string) => HistoryItem | undefined;
  /** Filter history by search term */
  searchHistory: (term: string) => HistoryItem[];
}

const isHistoryItem = (item: unknown): item is HistoryItem =>
  isRecord(item) &&
  isRecord(item.request) &&
  typeof item.request.url === 'string' &&
  typeof item.request.method === 'string';

const HISTORY: StoredFormat<HistoryItem[]> = {
  key: STORAGE_KEYS.apiTester.history,
  empty: [],
  parse: (data) => (Array.isArray(data) ? data.filter(isHistoryItem) : null),
  toJson: (items) => items,
};

const FAVORITES = storedTextSet(STORAGE_KEYS.apiTester.favorites);

export const useApiHistory = (): UseApiHistoryReturn => {
  const [history, updateHistory] = useStoredValue(HISTORY);
  const [favorites, changeFavorites] = useStoredValue(FAVORITES);

  const updateFavorites = useCallback(
    (update: (next: Set<string>) => void) =>
      changeFavorites((prev) => {
        const next = new Set(prev);
        update(next);
        return next;
      }),
    [changeFavorites]
  );

  /**
   * Add a new history item. A repeated request (same method + URL) replaces the
   * earlier one and keeps its ID and name, and with the ID its favorite mark.
   */
  const addHistory = useCallback(
    (
      state: ApiTesterState,
      response?: { status?: number; statusText?: string; timingMs?: number }
    ): HistoryItem => {
      const url = buildUrlWithParams(getBaseUrl(state.url), state.queryParams);
      const previous = loadStored(HISTORY).find(
        (item) => item.request.method === state.method && item.request.url === url
      );
      const newItem: HistoryItem = {
        id: previous?.id ?? generateId(),
        name: previous?.name,
        timestamp: Date.now(),
        request: {
          method: state.method,
          url,
          headers: state.headers.filter((h) => h.enabled && h.key),
          body: state.body,
        },
        response: response
          ? {
              status: response.status,
              statusText: response.statusText,
              timingMs: response.timingMs,
            }
          : undefined,
      };

      // Add new item at the beginning and drop the oldest ones without a star.
      // The star may have been set while the request was running.
      const starred = loadStored(FAVORITES);
      updateHistory((prev) => {
        let unstarred = 0;
        return [newItem, ...prev.filter((item) => item.id !== newItem.id)].filter(
          (item) => starred.has(item.id) || ++unstarred <= MAX_HISTORY_ITEMS
        );
      });

      return newItem;
    },
    [updateHistory]
  );

  /**
   * Remove a history item
   */
  const removeHistory = useCallback((id: string) => {
    updateHistory((prev) => prev.filter((item) => item.id !== id));
    // Also remove from favorites if present
    updateFavorites((next) => next.delete(id));
  }, [updateHistory, updateFavorites]);

  /**
   * Clear all history (preserves favorites)
   */
  const clearHistory = useCallback(() => {
    // Keep only favorited items
    const starred = loadStored(FAVORITES);
    updateHistory((prev) => prev.filter((item) => starred.has(item.id)));
    // Do not clear favorites - they should be preserved
  }, [updateHistory]);

  /**
   * Toggle favorite status
   */
  const toggleFavorite = useCallback((id: string) => {
    updateFavorites((next) => {
      if (!next.delete(id)) next.add(id);
    });
  }, [updateFavorites]);

  /**
   * Check if item is favorited
   */
  const isFavorite = useCallback((id: string) => favorites.has(id), [favorites]);

  /**
   * Rename a history item
   */
  const renameHistory = useCallback((id: string, name: string) => {
    updateHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name: name || undefined } : item))
    );
  }, [updateHistory]);

  /**
   * Get history item by ID
   */
  const getHistoryItem = useCallback(
    (id: string): HistoryItem | undefined => history.find((item) => item.id === id),
    [history]
  );

  /**
   * Filter history by search term
   */
  const searchHistory = useCallback(
    (term: string): HistoryItem[] => {
      if (!term.trim()) return history;
      const lower = term.toLowerCase();
      return history.filter(
        (item) =>
          item.name?.toLowerCase().includes(lower) ||
          item.request.url.toLowerCase().includes(lower) ||
          item.request.method.toLowerCase().includes(lower)
      );
    },
    [history]
  );

  return {
    history,
    favorites,
    addHistory,
    removeHistory,
    clearHistory,
    toggleFavorite,
    isFavorite,
    renameHistory,
    getHistoryItem,
    searchHistory,
  };
};

export default useApiHistory;
