import { safeSessionStorage } from './safeStorage';
import { SESSION_KEYS } from './storageKeys';

/** A short break in the connection should be over by then */
const RETRY_DELAY_MS = 800;

/**
 * Whether a reload brings the app back. Without a service worker, the browser
 * would replace the page with its own error page when the server is away.
 */
async function canReload(): Promise<boolean> {
  try {
    if (navigator.serviceWorker?.controller) return true;
  } catch {
    // Blocked together with the storage
  }
  try {
    return (await fetch(location.pathname, { cache: 'no-store' })).ok;
  } catch {
    return false;
  }
}

/**
 * Loads code or texts when they are needed and keeps them.
 *
 * A chunk can be missing: its name contains a hash, and a deploy removes the
 * files of the old version from the server while old pages are still open.
 */
export function createChunkLoader<Key extends string, Value>(
  name: string,
  fetchChunk: (key: Key) => Promise<Value>
) {
  const loaded = new Map<Key, Value>();
  const pending = new Map<Key, Promise<Value>>();
  const listeners = new Set<() => void>();
  const markOf = (key: Key) => `${name}:${key}`;

  const fetchWithRetry = async (key: Key) => {
    try {
      return await fetchChunk(key);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return fetchChunk(key);
    }
  };

  const keep = (key: Key, value: Value) => {
    loaded.set(key, value);
    if (safeSessionStorage.read(SESSION_KEYS.chunkReload) === markOf(key)) {
      safeSessionStorage.remove(SESSION_KEYS.chunkReload);
    }
    listeners.forEach((listener) => listener());
    return value;
  };

  /** Rejects after two failed attempts; the next call tries again. */
  const load = (key: Key): Promise<Value> => {
    const known = loaded.get(key);
    if (known !== undefined) return Promise.resolve(known);
    let request = pending.get(key);
    if (!request) {
      request = fetchWithRetry(key)
        .then((value) => keep(key, value))
        .finally(() => pending.delete(key));
      pending.set(key, request);
    }
    return request;
  };

  return {
    get: (key: Key) => loaded.get(key),
    load,
    /** For something that is probably needed soon; a failure does not matter. */
    preload: (key: Key) => void load(key).catch(() => {}),
    /**
     * After load() failed: reloads the page to get the current version, and
     * returns whether it does. Only for pages without anything to lose.
     *
     * The chunk is noted for this tab before the reload. While a note exists
     * there is no other reload, and only loading that same chunk removes it, so
     * a chunk that stays broken cannot cause a loop.
     * @param isNeeded - false when the user has moved on in the meantime
     */
    async recover(key: Key, isNeeded: () => boolean): Promise<boolean> {
      const hasNote = () =>
        safeSessionStorage.read(SESSION_KEYS.chunkReload) !== null;
      // Checked again after waiting: another chunk may have been faster
      if (hasNote() || !(await canReload()) || hasNote() || !isNeeded()) {
        return false;
      }
      const isNoted = safeSessionStorage.write(
        SESSION_KEYS.chunkReload,
        markOf(key),
        { isSilent: true }
      );
      if (!isNoted) return false; // Without the note it could loop
      window.location.reload();
      return true;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
