import { parseJson, safeLocalStorage } from './safeStorage';

/** How a list or another JSON value is stored. Define it outside of components. */
export interface StoredFormat<T> {
  key: string;
  /** Used if nothing is stored or it cannot be read */
  empty: T;
  /**
   * Null if this version cannot read the data: it is damaged or from a newer
   * version. It is never replaced then; changes stay in memory.
   */
  parse: (data: unknown) => T | null;
  toJson: (value: T) => unknown;
  /** For values the user does not change: do not report a failure */
  isSilent?: boolean;
}

export const loadStored = <T>({ key, parse, empty }: StoredFormat<T>): T =>
  safeLocalStorage.readJson(key, parse) ?? empty;

/**
 * Changes what is stored now, which includes changes of other tabs. Written at
 * once: one click is one write, and another tab gets it before its next change.
 */
export function changeStored<T>(
  format: StoredFormat<T>,
  change: (current: T) => T
) {
  const next = change(loadStored(format));
  safeLocalStorage.write(format.key, JSON.stringify(format.toJson(next)), {
    isSilent: format.isSilent,
    canReplace: (stored) => parseJson(stored, format.parse) !== null,
  });
}

/** For `useSyncExternalStore`: the same object as long as the stored text is the same */
interface StoredSource<T> {
  subscribe: (onChange: () => void) => () => void;
  getValue: () => T;
}

function createSource<T>(format: StoredFormat<T>): StoredSource<T> {
  let text: string | null | undefined;
  let value = format.empty;
  let readerCount = 0;
  /** Only while somebody listens: a change without a listener goes unnoticed */
  let isCurrent = false;
  return {
    subscribe(onChange) {
      readerCount++;
      isCurrent = false;
      const stop = safeLocalStorage.subscribe(format.key, () => {
        isCurrent = false;
        onChange();
      });
      return () => {
        readerCount--;
        stop();
      };
    },
    getValue() {
      if (isCurrent && readerCount > 0) return value;
      const stored = safeLocalStorage.read(format.key);
      if (stored !== text) {
        text = stored;
        value = loadStored(format);
      }
      isCurrent = true;
      return value;
    },
  };
}

const sources = new WeakMap<object, StoredSource<unknown>>();

/** One source for all components that read the same value */
export function getStoredSource<T>(format: StoredFormat<T>): StoredSource<T> {
  const source =
    (sources.get(format) as StoredSource<T> | undefined) ?? createSource(format);
  sources.set(format, source);
  return source;
}

/** Format of a set of texts, such as origins or ids */
export const storedTextSet = (key: string): StoredFormat<Set<string>> => ({
  key,
  empty: new Set(),
  parse: (data) =>
    Array.isArray(data)
      ? new Set(data.filter((entry) => typeof entry === 'string'))
      : null,
  toJson: (texts) => [...texts],
});
