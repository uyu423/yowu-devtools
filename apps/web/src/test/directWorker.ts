import { vi } from 'vitest';

/**
 * Replaces Worker, which jsdom does not have, by one that answers right after
 * the request with the result of a function.
 */
export function stubDirectWorker(answer: (request: never) => object) {
  class DirectWorker extends EventTarget {
    postMessage(request: { requestId?: number }) {
      const data = {
        success: true,
        ...answer(request as never),
        requestId: request.requestId,
      };
      this.dispatchEvent(new MessageEvent('message', { data }));
    }
    terminate() {}
  }
  vi.stubGlobal('Worker', DirectWorker);
}
