/**
 * useHistory - Hook for managing API Diff execution history
 */

import { useCallback } from 'react';
import type { HistoryItem, ApiDiffState } from '../types';
import { STORAGE_KEY_HISTORY, MAX_HISTORY_ITEMS, generateId } from '../constants';
import { useStoredValue } from '@/hooks/useStoredValue';
import { isRecord } from '@/lib/safeStorage';
import type { StoredFormat } from '@/lib/storedValue';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

interface HistoryStore {
  version: 2;
  items: HistoryItem[];
}

interface UseHistoryReturn {
  /** History items */
  items: HistoryItem[];
  /** Add a new history item */
  addItem: (state: ApiDiffState) => void;
  /** Delete a history item */
  deleteItem: (id: string) => void;
  /** Clear all history */
  clearAll: () => void;
  /** Load state from history item */
  loadItem: (item: HistoryItem) => ApiDiffState | null;
}

/**
 * Encode state to share string (base64 compressed)
 */
export const encodeShare = (state: Partial<ApiDiffState>): string => {
  const shareData = {
    method: state.method,
    path: state.path,
    params: state.params?.filter((p) => p.key.trim() || p.value.trim()),
    headers: state.headers?.filter((h) => h.key.trim() || h.value.trim()),
    body: state.body,
    domainA: state.domainA,
    domainB: state.domainB,
  };
  const json = JSON.stringify(shareData);
  return compressToEncodedURIComponent(json);
};

/**
 * Decode share string to state
 */
export const decodeShare = (encoded: string): Partial<ApiDiffState> | null => {
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/**
 * Generate history item name from state
 */
const generateHistoryName = (state: ApiDiffState): string => {
  const params = state.params.filter((p) => p.key.trim());
  const queryString =
    params.length > 0
      ? '?' + params.map((p) => `${p.key}=${p.value}`).join('&')
      : '';
  const truncatedPath =
    state.path.length > 30 ? state.path.slice(0, 30) + '...' : state.path;
  return `${state.method} ${truncatedPath}${queryString}`;
};

const isHistoryItem = (item: unknown): item is HistoryItem =>
  isRecord(item) &&
  typeof item.id === 'string' &&
  typeof item.name === 'string' &&
  typeof item.share === 'string';

const HISTORY: StoredFormat<HistoryItem[]> = {
  key: STORAGE_KEY_HISTORY,
  empty: [],
  parse: (data) =>
    isRecord(data) && data.version === 2 && Array.isArray(data.items)
      ? data.items.filter(isHistoryItem)
      : null,
  toJson: (items): HistoryStore => ({ version: 2, items }),
};

export const useHistory = (): UseHistoryReturn => {
  const [items, changeItems] = useStoredValue(HISTORY);

  // Add a new history item. Called after the requests: entries may have been
  // deleted since they started.
  const addItem = useCallback(
    (state: ApiDiffState) => {
      const newItem: HistoryItem = {
        id: generateId(),
        ts: Date.now(),
        name: generateHistoryName(state),
        share: encodeShare(state),
      };
      changeItems((prev) =>
        // Remove duplicate (same share value)
        [newItem, ...prev.filter((item) => item.share !== newItem.share)].slice(
          0,
          MAX_HISTORY_ITEMS
        )
      );
    },
    [changeItems]
  );

  // Delete a history item
  const deleteItem = useCallback(
    (id: string) => changeItems((prev) => prev.filter((item) => item.id !== id)),
    [changeItems]
  );

  // Clear all history
  const clearAll = useCallback(() => changeItems(() => []), [changeItems]);

  // Load state from history item
  const loadItem = useCallback((item: HistoryItem): ApiDiffState | null => {
    const decoded = decodeShare(item.share);
    if (!decoded) return null;
    return decoded as ApiDiffState;
  }, []);

  return {
    items,
    addItem,
    deleteItem,
    clearAll,
    loadItem,
  };
};

export default useHistory;

