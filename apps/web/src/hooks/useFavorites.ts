import { useCallback } from 'react';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { StoredFormat } from '@/lib/storedValue';
import { useStoredValue } from './useStoredValue';

/** In the order in which they were added */
const FAVORITES: StoredFormat<string[]> = {
  key: STORAGE_KEYS.common.favorites,
  empty: [],
  parse: (data) =>
    Array.isArray(data) ? data.filter((id) => typeof id === 'string') : null,
  toJson: (ids) => ids,
};

/** The favorite tools, the same in every component and tab */
export function useFavorites() {
  const [favorites, changeFavorites] = useStoredValue(FAVORITES);

  const toggleFavorite = useCallback(
    (toolId: string) =>
      changeFavorites((current) =>
        current.includes(toolId)
          ? current.filter((id) => id !== toolId)
          : [...current, toolId]
      ),
    [changeFavorites]
  );

  const addFavorite = useCallback(
    (toolId: string) =>
      changeFavorites((current) =>
        current.includes(toolId) ? current : [...current, toolId]
      ),
    [changeFavorites]
  );

  const removeFavorite = useCallback(
    (toolId: string) =>
      changeFavorites((current) => current.filter((id) => id !== toolId)),
    [changeFavorites]
  );

  const isFavorite = useCallback(
    (toolId: string) => favorites.includes(toolId),
    [favorites]
  );

  const clearFavorites = useCallback(
    () => changeFavorites(() => []),
    [changeFavorites]
  );

  return {
    favorites,
    toggleFavorite,
    addFavorite,
    removeFavorite,
    isFavorite,
    clearFavorites,
  } as const;
}
