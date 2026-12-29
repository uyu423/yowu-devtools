import { useState, useCallback, useEffect, useRef } from 'react';
import { parseJson, safeLocalStorage } from '@/lib/safeStorage';

/**
 * Options for useLocalStorage hook
 */
interface UseLocalStorageOptions {
  /**
   * Custom event name for cross-component synchronization within the same tab.
   * If provided, a custom event will be dispatched when the value changes.
   */
  syncEventName?: string;
  /**
   * Whether this version can use the stored value. If not, the initial value is
   * used and the stored one is never replaced. Define it outside of components.
   */
  isValid?: (value: unknown) => boolean;
  /** For values the user does not change: do not report a failure */
  isSilent?: boolean;
}

const isAnything = () => true;

/**
 * A hook for managing localStorage with React state synchronization.
 * Supports cross-tab synchronization via storage events and
 * cross-component synchronization within the same tab via custom events.
 *
 * @param key - The localStorage key
 * @param initialValue - The initial value if no value exists in localStorage
 * @param options - Optional configuration
 *
 * @example
 * ```tsx
 * const [favorites, setFavorites] = useLocalStorage<string[]>(
 *   'app:favorites',
 *   [],
 *   { syncEventName: 'favorites-changed' }
 * );
 * ```
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: UseLocalStorageOptions
) {
  // Extract syncEventName for stable dependency reference
  const syncEventName = options?.syncEventName;
  const isValid = options?.isValid ?? isAnything;
  const isSilent = options?.isSilent;

  // Use ref to track if this instance triggered the change
  // to avoid infinite loops when syncing
  const isLocalUpdate = useRef(false);

  // Store initialValue in ref to maintain stable reference
  // This prevents infinite loops when initialValue is an object/array
  const initialValueRef = useRef(initialValue);

  // Wrapped, because the stored value itself can be null
  const validate = useCallback(
    (value: unknown) => (isValid(value) ? { value: value as T } : null),
    [isValid]
  );

  // Initialize state with a function to read from localStorage
  const [storedValue, setStoredValue] = useState<T>(() => {
    const stored = safeLocalStorage.readJson(key, validate);
    return stored ? stored.value : initialValue;
  });

  // Read from localStorage (for event handlers)
  const readFromStorage = useCallback((): T => {
    const stored = safeLocalStorage.readJson(key, validate);
    return stored ? stored.value : initialValueRef.current;
  }, [key, validate]);

  // Write to localStorage
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        // Mark as local update
        isLocalUpdate.current = true;

        // Use functional update to avoid stale closure and dependency on storedValue
        setStoredValue((prevValue) => {
          // Allow value to be a function for same API as useState
          const valueToStore =
            value instanceof Function ? value(prevValue) : value;

          // Save to localStorage
          if (typeof window !== 'undefined') {
            safeLocalStorage.write(key, JSON.stringify(valueToStore), {
              isSilent,
              canReplace: (text) => parseJson(text, validate) !== null,
            });

            // Dispatch custom event for same-tab synchronization
            if (syncEventName) {
              window.dispatchEvent(
                new CustomEvent(syncEventName, { detail: valueToStore })
              );
            }
          }

          return valueToStore;
        });

        // Reset flag after a small delay
        setTimeout(() => {
          isLocalUpdate.current = false;
        }, 0);
      } catch (error) {
        console.error(`Failed to save to localStorage key "${key}":`, error);
      }
    },
    [key, syncEventName, validate, isSilent]
  );

  // Remove from localStorage
  const removeValue = useCallback(() => {
    setStoredValue(initialValueRef.current);
    safeLocalStorage.remove(key);
    if (syncEventName) {
      window.dispatchEvent(
        new CustomEvent(syncEventName, { detail: initialValueRef.current })
      );
    }
  }, [key, syncEventName]);

  // Listen for changes from other tabs (storage event)
  // and from other components in the same tab (custom event)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && !isLocalUpdate.current) {
        setStoredValue(readFromStorage());
      }
    };

    const handleCustomEvent = (e: Event) => {
      if (isLocalUpdate.current) return;

      const customEvent = e as CustomEvent<T>;
      if (customEvent.detail !== undefined) {
        setStoredValue(customEvent.detail);
      } else {
        setStoredValue(readFromStorage());
      }
    };

    // Listen for cross-tab changes
    window.addEventListener('storage', handleStorageChange);

    // Listen for same-tab changes from other components
    if (syncEventName) {
      window.addEventListener(syncEventName, handleCustomEvent);
    }

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      if (syncEventName) {
        window.removeEventListener(syncEventName, handleCustomEvent);
      }
    };
  }, [key, syncEventName, readFromStorage]);

  return [storedValue, setValue, removeValue] as const;
}
