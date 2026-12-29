import { useStoredValue } from '@/hooks/useStoredValue';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { storedTextSet } from '@/lib/storedValue';

const ALLOWLIST = storedTextSet(STORAGE_KEYS.apiTester.corsAllowlist);

/** Origin of a URL, or null for text that is not a URL */
export const getOrigin = (url: string): string | null => {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
};

/**
 * Origins for which the user allowed sending through the extension. API Tester and API
 * Diff share the list: its key has the name of the tool that had it first.
 */
export function useCorsAllowlist() {
  const [allowedOrigins, changeAllowlist] = useStoredValue(ALLOWLIST);

  return {
    allowedOrigins,
    isAllowed: (url: string) => {
      const origin = getOrigin(url);
      return origin !== null && allowedOrigins.has(origin);
    },
    /** Adds the origins of these URLs with one write */
    addOrigins: (urls: string[]) => {
      const origins = urls.map(getOrigin).filter((origin) => origin !== null);
      if (origins.length > 0) {
        changeAllowlist((previous) => new Set([...previous, ...origins]));
      }
    },
    removeOrigin: (origin: string) =>
      changeAllowlist(
        (previous) => new Set([...previous].filter((item) => item !== origin))
      ),
    clearAllowlist: () => changeAllowlist(() => new Set()),
  };
}
