import { vi } from 'vitest';
import { findFeatures } from '@/tools/regex/features';
import {
  getSupportedFlags,
  search,
  type SearchRequest,
} from '@/tools/regex/search';
import type { RegexWorkerMessage } from '@/workers/regex.worker';

/**
 * Replaces Worker by one that searches in the thread of the test and answers at
 * once. A request for which `isStuck` returns true gets no answer, like one with
 * catastrophic backtracking. Returns all workers that were started.
 */
export function stubRegexWorker(
  isStuck: (request: SearchRequest) => boolean = () => false
) {
  const workers: RegexWorkerStub[] = [];
  class RegexWorkerStub extends EventTarget {
    requests: SearchRequest[] = [];
    isTerminated = false;
    constructor() {
      super();
      workers.push(this);
      queueMicrotask(() =>
        this.answer({ type: 'ready', flags: getSupportedFlags() })
      );
    }
    answer(data: RegexWorkerMessage) {
      if (!this.isTerminated) {
        this.dispatchEvent(
          new MessageEvent('message', { data: structuredClone(data) })
        );
      }
    }
    postMessage(request: SearchRequest) {
      this.requests.push(request);
      const { pattern, flags } = request;
      this.answer({ type: 'features', features: findFeatures(pattern, flags) });
      if (isStuck(request)) return;
      const outcome = search(request, getSupportedFlags());
      this.answer({ type: 'outcome', outcome });
    }
    terminate() {
      this.isTerminated = true;
    }
  }
  vi.stubGlobal('Worker', RegexWorkerStub);
  return workers;
}
