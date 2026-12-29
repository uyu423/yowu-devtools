import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CompareRequest } from '@/workers/api-diff.worker';
import { stubDirectWorker } from '@/test/directWorker';
import { compareBodies } from '../utils/comparison';
import type { Responses } from './useApiDiffExecutor';
import { useComparison } from './useComparison';

const responses = (a: string | null, b: string | null): Responses => {
  const [responseA, responseB] = [a, b].map((rawBody) => ({
    ok: true,
    status: 200,
    elapsedMs: 1,
    sizeBytes: 1,
    headers: {},
    rawBody,
  }));
  return { responseA, responseB };
};
const large = (value: number) => JSON.stringify({ value, text: 'x'.repeat(600_000) });
const render = (initialProps: Responses | null) =>
  renderHook((props: Responses | null) => useComparison(props), { initialProps });

afterEach(() => vi.unstubAllGlobals());

it('has nothing to compare without responses', () => {
  expect(render(null).result.current).toEqual({
    comparison: null,
    isComparing: false,
    error: null,
  });
});

it('compares small bodies at once, without a worker', () => {
  const worker = vi.fn();
  vi.stubGlobal('Worker', worker);
  const { result } = render(responses('{"a":1}', '{"a":2}'));
  expect(result.current.isComparing).toBe(false);
  expect(result.current.comparison!.differences).toEqual([
    { path: 'a', textA: '1', textB: '2' },
  ]);
  expect(worker).not.toHaveBeenCalled();
});

describe('large bodies', () => {
  it.each([
    ['A', large(1), '{"value":2}'],
    ['B', '{"value":2}', large(1)],
  ])('are compared in the worker if side %s is large', (_side, a, b) => {
    const compare = vi.fn(({ a, b }: CompareRequest) => compareBodies(a, b));
    stubDirectWorker(compare);
    const { result } = render(responses(a, b));
    expect(compare).toHaveBeenCalledOnce();
    expect(result.current.isComparing).toBe(false);
    expect(result.current.comparison!.differences.map(({ path }) => path)).toEqual([
      'value',
      'text',
    ]);
  });

  it('never shows the result of older responses, and reports a failure', () => {
    const workers: EventTarget[] = [];
    vi.stubGlobal(
      'Worker',
      class extends EventTarget {
        constructor() {
          super();
          workers.push(this);
        }
        postMessage() {}
        terminate() {}
      }
    );
    const answer = (requestId: number, a: string, b: string) =>
      act(() => {
        workers[0].dispatchEvent(
          new MessageEvent('message', {
            data: { success: true, ...compareBodies(a, b), requestId },
          })
        );
      });
    const { result, rerender } = render(responses(large(1), large(1)));
    expect(result.current).toMatchObject({ comparison: null, isComparing: true });
    answer(1, '1', '1');
    expect(result.current.comparison!.isSame).toBe(true);

    rerender(responses(large(1), large(2)));
    expect(result.current).toMatchObject({ comparison: null, isComparing: true });
    act(() => void workers[0].dispatchEvent(new ErrorEvent('error', { message: 'out of memory' })));
    expect(result.current).toEqual({
      comparison: null,
      isComparing: false,
      error: { code: 'crash', message: 'out of memory' },
    });
  });
});
