import type { RegexWorkerMessage } from '@/workers/regex.worker';
import type { FeatureGroup } from './features';
import { ALL_FLAGS, type SearchOutcome, type SearchRequest } from './search';

/**
 * Useful expressions need milliseconds, and far less than a second for a text of
 * several MB, so 2 seconds leave room for slow phones. An expression with
 * catastrophic backtracking doubles its time with every character: waiting
 * longer would hardly ever bring a result, only a warm device.
 */
export const TIME_LIMIT_MS = 2_000;

/** For loading the file of the worker, which may come from a slow network */
export const START_LIMIT_MS = 10_000;

export type Outcome =
  | SearchOutcome
  /** Stopped after the time limit */
  | { kind: 'timeout' }
  /** The worker could not be loaded or broke down */
  | { kind: 'crash' }
  /** The browser has no workers or does not allow them */
  | { kind: 'unavailable' };

export interface SearchState {
  /** Flags the browser knows. All of them until the worker has checked it. */
  supportedFlags: string;
  running: SearchRequest | null;
  /** The last result with its request, also while the next search is running */
  finished: { request: SearchRequest; outcome: Outcome } | null;
  features: { request: SearchRequest; groups: FeatureGroup[] } | null;
}

/**
 * Runs one search at a time in a worker. Not `useWebWorker`: that one sends the
 * next request to the same worker, where it would wait behind an expression that
 * never ends, and counts the loading of the worker as time of the search.
 */
export function createSearchClient(createWorker: () => Worker) {
  let state: SearchState = {
    supportedFlags: ALL_FLAGS,
    running: null,
    finished: null,
    features: null,
  };
  const listeners = new Set<() => void>();
  let worker: Worker | null = null;
  let isReady = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function update(changes: Partial<SearchState>) {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  }

  function limitTime(ms: number, kind: 'timeout' | 'crash') {
    clearTimeout(timer);
    timer = setTimeout(() => fail(kind), ms);
  }

  function stopWorker() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    isReady = false;
  }

  function finish(request: SearchRequest, outcome: Outcome) {
    clearTimeout(timer);
    update({
      running: null,
      finished: { request, outcome },
      // Those of an older pattern, if the worker did not get that far
      features: state.features?.request === request ? state.features : null,
    });
  }

  function fail(kind: 'timeout' | 'crash') {
    stopWorker();
    if (state.running) finish(state.running, { kind });
    // Ready for the next pattern. Not after a crash, which could repeat forever.
    if (kind === 'timeout') startWorker();
  }

  function send(request: SearchRequest) {
    limitTime(TIME_LIMIT_MS, 'timeout');
    worker?.postMessage(request);
  }

  function receive(message: RegexWorkerMessage) {
    const { running } = state;
    if (message.type === 'ready') {
      isReady = true;
      update({ supportedFlags: message.flags });
      if (running) send(running);
    } else if (running) {
      if (message.type === 'features') {
        update({ features: { request: running, groups: message.features } });
      } else {
        finish(running, message.outcome);
      }
    }
  }

  function startWorker() {
    if (worker) return;
    let started: Worker;
    try {
      started = createWorker();
    } catch {
      // The next search tries again and reports it
      return;
    }
    worker = started;
    // Messages of a stopped worker can still be on their way
    started.addEventListener('message', ({ data }) => {
      if (worker === started) receive(data);
    });
    started.addEventListener('error', () => {
      if (worker === started) fail('crash');
    });
  }

  function search(request: SearchRequest | null) {
    // The running search may never end, and its result is not needed any more.
    // A worker that is still loading has not begun with it.
    if (state.running && isReady) stopWorker();
    startWorker();
    if (!request) {
      clearTimeout(timer);
      update({ running: null, finished: null, features: null });
    } else if (!worker) {
      finish(request, { kind: 'unavailable' });
    } else {
      update({ running: request });
      if (isReady) send(request);
      else limitTime(START_LIMIT_MS, 'crash');
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getState: () => state,
    /** Replaces the running search. Without a request, the worker only starts. */
    search,
    /** Repeats the last search, whose outcome stays until there is a new one */
    retry() {
      if (state.finished && !state.running) search(state.finished.request);
    },
    stop() {
      stopWorker();
      update({ running: null });
    },
  };
}
