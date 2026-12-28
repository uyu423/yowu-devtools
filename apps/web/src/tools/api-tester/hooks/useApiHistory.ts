/**
 * useApiHistory - Hook for managing API request history and favorites
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type { HistoryItem, ApiTesterState } from '../types';
import { buildUrlWithParams, generateId, getBaseUrl } from '../utils';
import { STORAGE_KEYS } from '@/lib/storageKeys';

const HISTORY_STORAGE_KEY = STORAGE_KEYS.apiTester.history;
const FAVORITES_STORAGE_KEY = STORAGE_KEYS.apiTester.favorites;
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

/**
 * Load history from localStorage
 */
const loadHistory = (): HistoryItem[] => {
  try {
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (stored) {
      const items: unknown = JSON.parse(stored);
      if (Array.isArray(items)) {
        return items.filter((item: HistoryItem | null) => item?.request);
      }
    }
  } catch {
    // The message of a parse error quotes the stored requests
    console.error('Failed to load API history');
  }
  return [];
};

/**
 * Save history to localStorage
 */
const saveHistory = (history: HistoryItem[]): void => {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save API history:', e);
  }
};

/**
 * Load favorites from localStorage
 */
const loadFavorites = (): Set<string> => {
  try {
    const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (stored) {
      return new Set(JSON.parse(stored));
    }
  } catch (e) {
    console.error('Failed to load API favorites:', e);
  }
  return new Set();
};

/**
 * Save favorites to localStorage
 */
const saveFavorites = (favorites: Set<string>): void => {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...favorites]));
  } catch (e) {
    console.error('Failed to save API favorites:', e);
  }
};

export const useApiHistory = (): UseApiHistoryReturn => {
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [favorites, setFavorites] = useState<Set<string>>(() => loadFavorites());

  // Save to localStorage when history changes
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // Save to localStorage when favorites change
  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  // Always the latest list, so that an update can also read it
  const historyRef = useRef(history);
  const updateHistory = useCallback(
    (update: (prev: HistoryItem[]) => HistoryItem[]) => {
      historyRef.current = update(historyRef.current);
      setHistory(historyRef.current);
    },
    []
  );

  // A request can finish after a star was set, so addHistory needs the latest marks
  const favoritesRef = useRef(favorites);
  const updateFavorites = useCallback((update: (next: Set<string>) => void) => {
    const next = new Set(favoritesRef.current);
    update(next);
    favoritesRef.current = next;
    setFavorites(next);
  }, []);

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
      const previous = historyRef.current.find(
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

      // Add new item at the beginning and drop the oldest ones without a star
      updateHistory((prev) => {
        let unstarred = 0;
        return [newItem, ...prev.filter((item) => item !== previous)].filter(
          (item) =>
            favoritesRef.current.has(item.id) || ++unstarred <= MAX_HISTORY_ITEMS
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
    updateHistory((prev) => prev.filter((item) => favorites.has(item.id)));
    // Do not clear favorites - they should be preserved
  }, [favorites, updateHistory]);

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
