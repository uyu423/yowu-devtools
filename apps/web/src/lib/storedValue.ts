import { parseJson, safeLocalStorage, type WriteOptions } from './safeStorage';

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
}

export const loadStored = <T>({ key, parse, empty }: StoredFormat<T>): T =>
  safeLocalStorage.readJson(key, parse) ?? empty;

/** Changes what is stored now, which includes changes of other tabs. */
export function changeStored<T>(
  format: StoredFormat<T>,
  change: (current: T) => T,
  options?: Pick<WriteOptions, 'isSilent'>
): T {
  const next = change(loadStored(format));
  safeLocalStorage.write(format.key, JSON.stringify(format.toJson(next)), {
    ...options,
    canReplace: (stored) => parseJson(stored, format.parse) !== null,
  });
  return next;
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
