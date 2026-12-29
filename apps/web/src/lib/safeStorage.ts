/**
 * The only access to localStorage and sessionStorage (enforced by ESLint).
 *
 * Browsers can block the storage (even reading `window.localStorage` throws
 * then), refuse writes when it is full, and return data that is damaged or was
 * written by a newer version. Nothing here throws. What cannot be stored stays
 * in memory, so it is there until the page is closed or reloaded.
 */

/**
 * - `notSaved`: the browser refused to store a change
 * - `kept`: the stored data cannot be read, so the change did not replace it
 * - `tooLarge`: a text of the user is not stored because of its length
 */
export type StorageProblem = 'notSaved' | 'kept' | 'tooLarge';

export interface WriteOptions {
  /** For values the user did not change: do not report a failure */
  isSilent?: boolean;
  /** Whether the stored text may be replaced. If not, the value stays in memory. */
  canReplace?: (stored: string) => boolean;
}

interface Unsaved {
  value: string;
  /** What was stored at that time. Another text is newer, from another tab. */
  stored: string | null;
}

const reported = new Set<StorageProblem>();
const listeners = new Set<(problem: StorageProblem) => void>();

/** Tells about each kind of problem once, when a change of the user is affected. */
export function onStorageProblem(listener: (problem: StorageProblem) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function reportStorageProblem(problem: StorageProblem) {
  if (reported.has(problem)) return;
  reported.add(problem);
  // Some callers write while React commits, when no other state may be set
  queueMicrotask(() => listeners.forEach((listener) => listener(problem)));
}

/** The parsed JSON as `validate` returns it, or null if it cannot be used */
export function parseJson<T>(
  text: string,
  validate: (data: unknown) => T | null
): T | null {
  try {
    return validate(JSON.parse(text));
  } catch {
    return null;
  }
}

export const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null && !Array.isArray(data);

function createSafeStorage(name: 'localStorage' | 'sessionStorage') {
  const unsaved = new Map<string, Unsaved>();
  const readers = new Map<string, Set<() => void>>();

  const notify = (key: string) =>
    readers.get(key)?.forEach((onChange) => onChange());
  /** From another tab. Without a key, everything has been cleared. */
  const onStorage = ({ key }: StorageEvent) =>
    (key === null ? [...readers.keys()] : [key]).forEach(notify);

  const readStored = (key: string): string | null => {
    try {
      return window[name].getItem(key);
    } catch {
      return null;
    }
  };

  const read = (key: string): string | null => {
    const stored = readStored(key);
    const own = unsaved.get(key);
    if (!own) return stored;
    if (own.stored === stored) return own.value;
    unsaved.delete(key);
    return stored;
  };

  return {
    /** Null if there is nothing or the storage is blocked */
    read,

    /** Tells about every change of a key, on this page and in another tab */
    subscribe(key: string, onChange: () => void) {
      if (readers.size === 0) window.addEventListener('storage', onStorage);
      const ofKey = readers.get(key) ?? new Set();
      readers.set(key, ofKey.add(onChange));
      return () => {
        ofKey.delete(onChange);
        if (ofKey.size === 0) readers.delete(key);
        if (readers.size === 0) window.removeEventListener('storage', onStorage);
      };
    },

    /** Null if there is nothing or `validate` returns null or throws */
    readJson<T>(key: string, validate: (data: unknown) => T | null): T | null {
      const text = read(key);
      if (text === null) return null;
      const value = parseJson(text, validate);
      // Without the error: its message quotes the stored data
      if (value === null) console.error(`Failed to read ${name} key "${key}"`);
      return value;
    },

    /** Returns whether the value is stored, not only kept in memory. */
    write(
      key: string,
      value: string,
      { isSilent = false, canReplace }: WriteOptions = {}
    ): boolean {
      let problem: StorageProblem = 'kept';
      const stored = canReplace ? readStored(key) : null;
      if (stored === null || canReplace!(stored)) {
        try {
          window[name].setItem(key, value);
          unsaved.delete(key);
          notify(key);
          return true;
        } catch (error) {
          console.error(`Failed to save to ${name} key "${key}":`, error);
          problem = 'notSaved';
        }
      }
      unsaved.set(key, { value, stored: readStored(key) });
      notify(key);
      if (!isSilent) reportStorageProblem(problem);
      return false;
    },

    remove(key: string): void {
      unsaved.delete(key);
      try {
        window[name].removeItem(key);
      } catch (error) {
        console.error(`Failed to remove ${name} key "${key}":`, error);
      }
      notify(key);
    },

    /** Everything that is really stored, for the storage manager */
    entries(): [key: string, value: string][] {
      try {
        const storage = window[name];
        return Array.from({ length: storage.length }, (_, index) => {
          const key = storage.key(index)!;
          return [key, storage.getItem(key) ?? ''];
        });
      } catch {
        return [];
      }
    },

    /** For tests: like a new visit */
    forget: () => unsaved.clear(),
  };
}

export const safeLocalStorage = createSafeStorage('localStorage');
export const safeSessionStorage = createSafeStorage('sessionStorage');

/** For tests: values in memory and reports end with the page */
export function startNewVisit() {
  safeLocalStorage.forget();
  safeSessionStorage.forget();
  reported.clear();
}
