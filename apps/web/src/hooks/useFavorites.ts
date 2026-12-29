import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';

const STORAGE_KEY = STORAGE_KEYS.common.favorites;
const SYNC_EVENT_NAME = 'favorites-changed';

/** The saved value may be damaged or written by another version */
const toFavorites = (saved: unknown): string[] =>
  Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];

/**
 * Hook for managing favorite tools.
 * Favorites are persisted in localStorage and synchronized across tabs and components.
 */
export function useFavorites() {
  const [saved, setFavorites] = useLocalStorage<string[]>(
    STORAGE_KEY,
    [],
    { syncEventName: SYNC_EVENT_NAME, isValid: Array.isArray }
  );
  const favorites = useMemo(() => toFavorites(saved), [saved]);

  const toggleFavorite = useCallback(
    (toolId: string) => {
      setFavorites((current) => {
        const prev = toFavorites(current);
        const isFavorite = prev.includes(toolId);
        return isFavorite
          ? prev.filter((id) => id !== toolId) // Remove
          : [...prev, toolId]; // Add (maintain registration order)
      });
    },
    [setFavorites]
  );

  const addFavorite = useCallback(
    (toolId: string) => {
      setFavorites((current) => {
        const prev = toFavorites(current);
        if (prev.includes(toolId)) return prev;
        return [...prev, toolId];
      });
    },
    [setFavorites]
  );

  const removeFavorite = useCallback(
    (toolId: string) => {
      setFavorites((current) =>
        toFavorites(current).filter((id) => id !== toolId)
      );
    },
    [setFavorites]
  );

  const isFavorite = useCallback(
    (toolId: string) => favorites.includes(toolId),
    [favorites]
  );

  const clearFavorites = useCallback(() => {
    setFavorites([]);
  }, [setFavorites]);

  return {
    favorites,
    toggleFavorite,
    addFavorite,
    removeFavorite,
    isFavorite,
    clearFavorites,
  } as const;
}
