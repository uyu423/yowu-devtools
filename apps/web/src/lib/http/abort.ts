import { FAILURE_CODES, HttpError } from './failure';

export const cancelledError = () => new HttpError(FAILURE_CODES.CANCELLED, 'Request cancelled');

/**
 * Wait for a promise, but fail with the code CANCELLED as soon as the signal is
 * aborted. A later result of the promise is ignored.
 */
export const untilAborted = <T>(promise: Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise((resolve, reject) => {
    const abort = () => reject(cancelledError());
    if (signal.aborted) abort();
    signal.addEventListener('abort', abort);
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });

export interface TimeLimit {
  /** Aborted by the time limit or by the signal of the caller */
  signal: AbortSignal;
  isTimedOut: () => boolean;
  /** Call this when the whole exchange has ended, including the body */
  release: () => void;
}

/** One time limit for a request. It leaves other requests with the same `cancelSignal` alone. */
export const createTimeLimit = (timeoutMs: number, cancelSignal: AbortSignal): TimeLimit => {
  const controller = new AbortController();
  const timeout = new DOMException('Request timed out', 'TimeoutError');
  const cancel = () => controller.abort();
  const timeoutId = setTimeout(() => controller.abort(timeout), timeoutMs);
  cancelSignal.addEventListener('abort', cancel);
  if (cancelSignal.aborted) cancel();

  return {
    signal: controller.signal,
    isTimedOut: () => controller.signal.reason === timeout,
    release: () => {
      clearTimeout(timeoutId);
      cancelSignal.removeEventListener('abort', cancel);
    },
  };
};
