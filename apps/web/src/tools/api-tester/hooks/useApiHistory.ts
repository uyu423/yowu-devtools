import { useCallback } from 'react';
import { useStoredValue } from '@/hooks/useStoredValue';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import {
  loadStored,
  storedTextSet,
  type StoredFormat,
} from '@/lib/storedValue';
import { withoutFiles } from '../state';
import type { ApiTesterState, HistoryItem } from '../types';
import { buildUrlWithParams, getBaseUrl } from '../utils';

/** Limit for requests without a star; starred ones are always kept */
const MAX_HISTORY_ITEMS = 30;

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

/** Sent requests, most recent first, and the IDs of the starred ones */
export const useApiHistory = () => {
  const [history, updateHistory] = useStoredValue(HISTORY);
  const [favorites, changeFavorites] = useStoredValue(FAVORITES);

  const updateFavorites = (update: (next: Set<string>) => void) =>
    changeFavorites((prev) => {
      const next = new Set(prev);
      update(next);
      return next;
    });

  /**
   * Add a new history item. A repeated request (same method + URL) replaces the
   * earlier one and keeps its ID and name, and with the ID its favorite mark.
   */
  const addHistory = useCallback(
    (
      state: ApiTesterState,
      response?: HistoryItem['response']
    ): HistoryItem => {
      const url = buildUrlWithParams(getBaseUrl(state.url), state.queryParams);
      const previous = loadStored(HISTORY).find(
        ({ request }) => request.method === state.method && request.url === url
      );
      const newItem: HistoryItem = {
        id: previous?.id ?? crypto.randomUUID(),
        name: previous?.name,
        timestamp: Date.now(),
        request: {
          method: state.method,
          url,
          headers: state.headers.filter((h) => h.enabled && h.key),
          body: withoutFiles(state.body),
        },
        response,
      };

      // Add new item at the beginning and drop the oldest ones without a star.
      // The star may have been set while the request was running.
      const starred = loadStored(FAVORITES);
      updateHistory((prev) => {
        let unstarred = 0;
        return [
          newItem,
          ...prev.filter((item) => item.id !== newItem.id),
        ].filter(
          (item) => starred.has(item.id) || ++unstarred <= MAX_HISTORY_ITEMS
        );
      });

      return newItem;
    },
    [updateHistory]
  );

  return {
    history,
    favorites,
    addHistory,
    removeHistory: (id: string) => {
      updateHistory((prev) => prev.filter((item) => item.id !== id));
      updateFavorites((next) => next.delete(id));
    },
    /** Keeps the starred requests */
    clearHistory: () => {
      const starred = loadStored(FAVORITES);
      updateHistory((prev) => prev.filter((item) => starred.has(item.id)));
    },
    toggleFavorite: (id: string) =>
      updateFavorites((next) => {
        if (!next.delete(id)) next.add(id);
      }),
    renameHistory: (id: string, name: string) =>
      updateHistory((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, name: name || undefined } : item
        )
      ),
  };
};
