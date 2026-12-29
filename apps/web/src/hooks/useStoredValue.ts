import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { safeLocalStorage } from '@/lib/safeStorage';
import {
  changeStored,
  getStoredSource,
  type StoredFormat,
} from '@/lib/storedValue';

/**
 * A stored value and a function to change it. Every component on the page and
 * every tab shows the same value. Call the function from handlers only: it saves
 * at once. It starts from what is stored now, so it can also be called after a
 * request, and changes of other tabs are kept.
 */
export function useStoredValue<T>(format: StoredFormat<T>) {
  const { subscribe, getValue } = getStoredSource(format);
  const value = useSyncExternalStore(subscribe, getValue);
  const change = useCallback(
    (update: (current: T) => T) => changeStored(format, update),
    [format]
  );
  return [value, change] as const;
}

/** Saves the size of a panel after the user changed it, not when it opens. */
export function useSaveSize(key: string | undefined, size: number) {
  const savedRef = useRef(size);
  useEffect(() => {
    if (size === savedRef.current) return;
    savedRef.current = size;
    if (key) safeLocalStorage.write(key, String(size));
  }, [key, size]);
}
