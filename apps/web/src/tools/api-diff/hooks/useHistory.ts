import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import { useStoredValue } from '@/hooks/useStoredValue';
import { isRecord } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { StoredFormat } from '@/lib/storedValue';
import { isFilledIn } from '../state';
import type { ApiDiffState, HistoryItem } from '../types';

const MAX_ITEMS = 30;

export const encodeShare = (state: Partial<ApiDiffState>): string =>
  compressToEncodedURIComponent(
    JSON.stringify({
      method: state.method,
      path: state.path,
      params: state.params?.filter(isFilledIn),
      headers: state.headers?.filter(isFilledIn),
      body: state.body,
      domainA: state.domainA,
      domainB: state.domainB,
    })
  );

export const decodeShare = (encoded: string): Partial<ApiDiffState> | null => {
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
};

/** For example "GET /users?id=1" */
const getName = ({ method, path, params }: ApiDiffState): string => {
  const query = params
    .filter((p) => p.key.trim())
    .map((p) => `${p.key}=${p.value}`)
    .join('&');
  const shortPath = path.length > 30 ? `${path.slice(0, 30)}...` : path;
  return `${method} ${shortPath}${query && `?${query}`}`;
};

const isHistoryItem = (item: unknown): item is HistoryItem =>
  isRecord(item) &&
  typeof item.id === 'string' &&
  typeof item.name === 'string' &&
  typeof item.share === 'string';

const HISTORY: StoredFormat<HistoryItem[]> = {
  key: STORAGE_KEYS.apiDiff.history,
  empty: [],
  parse: (data) =>
    isRecord(data) && data.version === 2 && Array.isArray(data.items)
      ? data.items.filter(isHistoryItem)
      : null,
  toJson: (items) => ({ version: 2, items }),
};

export function useHistory() {
  const [items, changeItems] = useStoredValue(HISTORY);

  return {
    items,
    /** Called after the requests: entries may have been deleted since they started */
    addItem: (state: ApiDiffState) => {
      const newItem: HistoryItem = {
        id: crypto.randomUUID(),
        ts: Date.now(),
        name: getName(state),
        share: encodeShare(state),
      };
      changeItems((previous) =>
        // The same request again moves to the top
        [
          newItem,
          ...previous.filter((item) => item.share !== newItem.share),
        ].slice(0, MAX_ITEMS)
      );
    },
    deleteItem: (id: string) =>
      changeItems((previous) => previous.filter((item) => item.id !== id)),
    clearAll: () => changeItems(() => []),
    /** Null if the entry is damaged */
    loadItem: (item: HistoryItem) => decodeShare(item.share),
  };
}
