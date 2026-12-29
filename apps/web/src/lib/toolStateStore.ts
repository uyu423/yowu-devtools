import {
  isRecord,
  parseJson,
  reportStorageProblem,
  safeLocalStorage,
} from './safeStorage';
import { buildToolStateKey } from './storageKeys';

/**
 * The state of each tool, outside of React: one store per storage key, read with
 * `useSyncExternalStore`. A change is on the page at once and in the storage a
 * moment later, or as soon as the user leaves the tool or the page.
 *
 * Two tabs with the same tool: each shows its own work, and nothing the other one
 * does changes it. The storage has the state of the last action of the user in any
 * tab, and a reload or another tab opens that one. An action counts from the moment
 * the user did it (`updatedAt`), not from when it is written. A write that waits
 * is therefore dropped if another tab has stored a later action meanwhile. The page
 * keeps what it shows, and its next action is the latest one again.
 *
 * Only `change()` leads to a write. Opening a tool or a shared link does not.
 */

/** After the last change. Typing without a pause is written every `MAX_WAIT_MS`. */
const WAIT_MS = 500;
const MAX_WAIT_MS = 2_000;

/**
 * A longer text is not stored. Writing it blocks the page, and few of them fill
 * the 5 million characters that a browser gives to all tools together.
 */
export const MAX_STORED_TEXT_LENGTH = 1_000_000;

export interface ChangeOptions<T> {
  /** What to keep for the next visit. Called when the state is written. */
  toStored: (state: T) => Partial<T>;
  /** Do not report a text that is too large: the tool says so itself */
  isLargeTextNoted?: boolean;
}

export interface ToolStateStore<T> {
  getState: () => T;
  subscribe: (listener: () => void) => () => void;
  /** Whether the page shows it now */
  isInUse: () => boolean;
  /** Shows content that the user has not changed, so it is not stored */
  open: (state: T) => void;
  /** An action of the user */
  change: (updater: (previous: T) => T, options: ChangeOptions<T>) => void;
  /** Stores a change that waits */
  flush: () => void;
  /** The stored state with the texts that were too large for it, if this page has them */
  readLarge: () => Partial<T> | null;
}

interface PendingWrite<T> extends ChangeOptions<T> {
  /** When the user made the last change */
  changedAt: number;
}

/** Whether another tab has stored an action that came after `changedAt` */
function isStoredLater(key: string, changedAt: number): boolean {
  const text = safeLocalStorage.read(key);
  if (text === null) return false;
  const storedAt = parseJson(text, (data) =>
    isRecord(data) && typeof data.updatedAt === 'number' ? data.updatedAt : null
  );
  // A time in the future comes from a wrong clock. It must not block every write.
  return storedAt !== null && storedAt > changedAt && storedAt <= Date.now();
}

function createStore<T>(key: string, initialState: T): ToolStateStore<T> {
  let state = initialState;
  let pending: PendingWrite<T> | null = null;
  let waitTimer: ReturnType<typeof setTimeout> | undefined;
  let maxWaitTimer: ReturnType<typeof setTimeout> | undefined;
  let large: { text: string; state: Partial<T> } | null = null;
  const listeners = new Set<() => void>();

  const show = (next: T) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const flush = () => {
    if (!pending) return;
    const { changedAt, toStored, isLargeTextNoted } = pending;
    pending = null;
    clearTimeout(waitTimer);
    clearTimeout(maxWaitTimer);
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', flushIfHidden);

    const stored = toStored(state);
    if (isStoredLater(key, changedAt)) return;

    let hasLargeText = false;
    const text = JSON.stringify(
      { state: stored, updatedAt: changedAt },
      (_, value: unknown) => {
        if (typeof value !== 'string' || value.length <= MAX_STORED_TEXT_LENGTH) {
          return value;
        }
        hasLargeText = true;
        return '';
      }
    );
    large = hasLargeText ? { text, state: stored } : null;
    safeLocalStorage.write(key, text);
    if (hasLargeText && !isLargeTextNoted) reportStorageProblem('tooLarge');
  };

  const flushIfHidden = () => {
    if (document.visibilityState === 'hidden') flush();
  };

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        // The user leaves the tool
        if (listeners.size === 0) flush();
      };
    },

    isInUse: () => listeners.size > 0,

    open: show,

    change(updater, options) {
      const isFirst = !pending;
      const next = updater(state);
      pending = { ...options, changedAt: Date.now() };
      if (isFirst) {
        window.addEventListener('pagehide', flush);
        document.addEventListener('visibilitychange', flushIfHidden);
        maxWaitTimer = setTimeout(flush, MAX_WAIT_MS);
      }
      clearTimeout(waitTimer);
      waitTimer = setTimeout(flush, WAIT_MS);
      show(next);
      // For example a file that was read after the user has left the tool
      if (listeners.size === 0) flush();
    },

    flush,

    readLarge: () =>
      large && safeLocalStorage.read(key) === large.text ? large.state : null,
  };
}

const stores = new Map<string, ToolStateStore<unknown>>();

/** The store of a tool. `defaultState` is only used the first time. */
export function getToolStateStore<T>(
  toolId: string,
  defaultState: T
): ToolStateStore<T> {
  const key = buildToolStateKey(toolId);
  const store =
    (stores.get(key) as ToolStateStore<T> | undefined) ??
    createStore(key, defaultState);
  stores.set(key, store as ToolStateStore<unknown>);
  return store;
}

/** Before something else reads the storage of the tools */
export const flushToolStates = () => stores.forEach((store) => store.flush());
