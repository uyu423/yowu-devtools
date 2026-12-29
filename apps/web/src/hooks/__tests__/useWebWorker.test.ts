import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  describeWorkerError,
  shouldUseWorkerForData,
  shouldUseWorkerForText,
  useWebWorker,
  type WorkerError,
} from '../useWebWorker';

class FakeWorker extends EventTarget {
  static created: FakeWorker[] = [];
  postMessage = vi.fn();
  terminate = vi.fn();
  args: unknown[];
  constructor(...args: unknown[]) {
    super();
    this.args = args;
    FakeWorker.created.push(this);
  }
  reply(data: object) {
    act(() => void this.dispatchEvent(new MessageEvent('message', { data })));
  }
  crash(message?: string) {
    act(() => void this.dispatchEvent(new ErrorEvent('error', { message })));
  }
}

interface Props {
  request: { input: string } | null;
  requestId?: number;
  shouldUseWorker?: boolean;
  workerUrl?: string | (() => Worker);
  timeout?: number;
}

const onMessage = vi.fn();
const onError = vi.fn();

function setup(initialProps: Props) {
  return renderHook(
    ({ shouldUseWorker = true, workerUrl = '/w.js', ...props }: Props) =>
      useWebWorker<{ input: string }, { success: boolean; output?: string }>({
        shouldUseWorker,
        workerUrl,
        onMessage,
        onError,
        ...props,
      }),
    { initialProps }
  );
}

const IDLE = { result: null, isProcessing: false, error: null };
const A = { input: 'a' };
const B = { input: 'b' };

beforeEach(() => {
  FakeWorker.created = [];
  onMessage.mockReset();
  onError.mockReset();
  vi.stubGlobal('Worker', FakeWorker);
});

describe('useWebWorker', () => {
  it('sends the request and returns the answer', () => {
    const { result } = setup({ request: A, requestId: 1 });
    const [worker] = FakeWorker.created;
    expect(worker.args).toEqual(['/w.js', { type: 'module' }]);
    expect(worker.postMessage).toHaveBeenCalledExactlyOnceWith({
      input: 'a',
      requestId: 1,
    });
    expect(result.current).toEqual({ ...IDLE, isProcessing: true });

    const answer = { success: true, output: 'A', requestId: 1 };
    worker.reply(answer);
    expect(result.current).toEqual({ ...IDLE, result: answer });
    expect(onMessage).toHaveBeenCalledExactlyOnceWith(answer);
  });

  it('numbers requests itself and accepts answers without a number', () => {
    const { result } = setup({ request: A });
    const [worker] = FakeWorker.created;
    expect(worker.postMessage.mock.calls[0][0].requestId).toEqual(
      expect.any(Number)
    );
    worker.reply({ success: true, output: 'A' });
    expect(result.current.result).toEqual({ success: true, output: 'A' });
  });

  it('tells its own requests apart, even within a millisecond', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: 0 });
    const { result, rerender } = setup({ request: A });
    rerender({ request: B });
    const [worker] = FakeWorker.created;
    const [first, second] = worker.postMessage.mock.calls.map(([message]) => message.requestId);
    worker.reply({ success: true, output: 'A', requestId: first });
    expect(result.current).toEqual({ ...IDLE, isProcessing: true });
    worker.reply({ success: true, output: 'B', requestId: second });
    expect(result.current.result?.output).toBe('B');
  });

  it('keeps the last answer during the next request, but not after a pause', () => {
    const { result, rerender } = setup({ request: A, requestId: 1 });
    const answer = { success: true, output: 'A', requestId: 1 };
    FakeWorker.created[0].reply(answer);
    rerender({ request: B, requestId: 2 });
    expect(result.current).toEqual({ result: answer, isProcessing: true, error: null });
    rerender({ request: null });
    expect(result.current).toEqual(IDLE);
    rerender({ request: A, requestId: 3 });
    expect(result.current).toEqual({ ...IDLE, isProcessing: true });
  });

  it('ignores the late answer to an earlier request', () => {
    const { result, rerender } = setup({ request: A, requestId: 1 });
    rerender({ request: B, requestId: 2 });
    const [worker] = FakeWorker.created;
    expect(FakeWorker.created).toHaveLength(1);

    worker.reply({ success: true, output: 'A', requestId: 1 });
    expect(result.current).toEqual({ ...IDLE, isProcessing: true });
    worker.reply({ success: true, output: 'B', requestId: 2 });
    expect(result.current.result?.output).toBe('B');
    expect(onMessage).toHaveBeenCalledOnce();
  });

  it.each([
    [{ success: false, error: 'bad input' }, { code: 'failed', message: 'bad input' }],
    [{ success: false }, { code: 'crash' }],
  ])('turns the failed answer %j into an error', (answer, error) => {
    const { result } = setup({ request: A, requestId: 1 });
    FakeWorker.created[0].reply(answer);
    expect(result.current).toEqual({ ...IDLE, error });
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(onMessage).not.toHaveBeenCalled();
  });

  it('clears an error when the next request starts', () => {
    const { result, rerender } = setup({ request: A, requestId: 1 });
    FakeWorker.created[0].reply({ success: false, error: 'bad input' });
    rerender({ request: B, requestId: 2 });
    expect(result.current).toEqual({ ...IDLE, isProcessing: true });
  });

  it.each([
    ['script failed', { code: 'crash', message: 'script failed' }],
    [undefined, { code: 'crash' }],
  ])('reports a crash with message %j', (message, error) => {
    const { result } = setup({ request: A });
    FakeWorker.created[0].crash(message);
    expect(result.current).toEqual({ ...IDLE, error });
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('stops a worker that takes too long and uses a new one afterwards', () => {
    vi.useFakeTimers();
    const { result, rerender } = setup({ request: A, requestId: 1 });
    act(() => void vi.advanceTimersByTime(9_999));
    expect(result.current.isProcessing).toBe(true);
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current).toEqual({
      ...IDLE,
      error: { code: 'timeout', seconds: 10 },
    });
    expect(onError).toHaveBeenCalledOnce();
    expect(FakeWorker.created[0].terminate).toHaveBeenCalledOnce();

    rerender({ request: B, requestId: 2 });
    FakeWorker.created[1].reply({ success: true, output: 'B', requestId: 2 });
    expect(result.current.result?.output).toBe('B');
  });

  it.each(['reply', 'crash'] as const)('stops the clock after a %s', (event) => {
    vi.useFakeTimers();
    setup({ request: A, requestId: 1, timeout: 50 });
    const [worker] = FakeWorker.created;
    if (event === 'reply') worker.reply({ success: true });
    else worker.crash('x');
    onError.mockClear();
    act(() => void vi.advanceTimersByTime(100));
    expect(onError).not.toHaveBeenCalled();
    expect(worker.terminate).not.toHaveBeenCalled();
  });

  it.each([
    ['the request is withdrawn', { request: null }],
    ['the worker is no longer needed', { request: A, shouldUseWorker: false }],
  ])('cancels the work when %s', (_, next) => {
    vi.useFakeTimers();
    const { result, rerender } = setup({ request: A, requestId: 1 });
    const [worker] = FakeWorker.created;
    rerender(next);
    expect(worker.terminate).toHaveBeenCalledOnce();
    worker.reply({ success: true, output: 'A', requestId: 1 });
    act(() => void vi.advanceTimersByTime(20_000));
    expect(result.current).toEqual(IDLE);
    expect(onMessage).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('terminates the worker on unmount', () => {
    const { unmount } = setup({ request: A });
    unmount();
    expect(FakeWorker.created[0].terminate).toHaveBeenCalledOnce();
  });

  it('accepts a function that creates the worker', () => {
    const worker = new FakeWorker();
    setup({ request: A, workerUrl: () => worker as unknown as Worker });
    expect(worker.postMessage).toHaveBeenCalled();
    expect(FakeWorker.created).toEqual([worker]);
  });

  it.each([
    [new Error('blocked by CSP'), { code: 'crash', message: 'blocked by CSP' }],
    ['text', { code: 'crash' }],
  ])('reports a worker that cannot be created (%s)', async (thrown, error) => {
    const workerUrl = () => {
      throw thrown;
    };
    const { result } = setup({ request: A, workerUrl });
    await act(async () => {});
    expect(result.current).toEqual({ ...IDLE, error });
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('says nothing about a failed start once the request is withdrawn', async () => {
    const workerUrl = () => {
      throw new Error('blocked by CSP');
    };
    const { result, rerender } = setup({ request: A, workerUrl });
    rerender({ request: null, workerUrl });
    await act(async () => {});
    expect(result.current).toEqual(IDLE);
  });

  it('stays idle in browsers without workers', () => {
    vi.stubGlobal('Worker', undefined);
    expect(setup({ request: A }).result.current).toEqual(IDLE);
  });
});

describe('describeWorkerError', () => {
  const t = (key: string) =>
    ({ 'common.workerTimeout': 'over {seconds} s', 'common.workerCrash': 'crashed' })[key] ?? key;

  it.each<[WorkerError | null, string | null]>([
    [null, null],
    [{ code: 'timeout', seconds: 10 }, 'over 10 s'],
    [{ code: 'crash' }, 'crashed'],
    [{ code: 'crash', message: 'out of memory' }, 'crashed (out of memory)'],
    [{ code: 'failed', message: 'Unexpected token' }, 'Unexpected token'],
  ])('describes %j', (error, text) => {
    expect(describeWorkerError(error, t)).toBe(text);
  });
});

describe('worker thresholds', () => {
  it('uses a worker above one million bytes or ten thousand lines', () => {
    expect(shouldUseWorkerForData(1_000_000, 10_000)).toBe(false);
    expect(shouldUseWorkerForData(1_000_001, 1)).toBe(true);
    expect(shouldUseWorkerForData(1, 10_001)).toBe(true);
  });

  it('measures text in UTF-8 bytes and lines', () => {
    expect(shouldUseWorkerForText('한한', 5)).toBe(true);
    expect(shouldUseWorkerForText('한한', 6)).toBe(false);
    expect(shouldUseWorkerForText('a\nb\nc', 100, 2)).toBe(true);
    expect(shouldUseWorkerForText('a\nb', 100, 2)).toBe(false);
    expect(shouldUseWorkerForText(' \n \n ', 1, 1)).toBe(false);
  });

  it('never asks for a worker that the browser does not have', () => {
    vi.stubGlobal('Worker', undefined);
    expect(shouldUseWorkerForData(2_000_000, 1)).toBe(false);
    expect(shouldUseWorkerForText('long text', 1)).toBe(false);
  });
});
