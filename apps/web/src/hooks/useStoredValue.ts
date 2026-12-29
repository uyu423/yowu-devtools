import { useCallback, useEffect, useRef, useState } from 'react';
import { safeLocalStorage } from '@/lib/safeStorage';
import { changeStored, loadStored, type StoredFormat } from '@/lib/storedValue';

/**
 * A stored value and a function to change it. Call the function from handlers
 * only: it saves at once. It starts from what is stored now, so it can also be
 * called after a request, and changes of other tabs are kept.
 */
export function useStoredValue<T>(format: StoredFormat<T>) {
  const [value, setValue] = useState(() => loadStored(format));

  // Another tab changed the value. A cleared storage has no key.
  useEffect(() => {
    const onStorage = ({ key }: StorageEvent) => {
      if (key === format.key || key === null) setValue(loadStored(format));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [format]);

  const change = useCallback(
    (update: (current: T) => T) => setValue(changeStored(format, update)),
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
