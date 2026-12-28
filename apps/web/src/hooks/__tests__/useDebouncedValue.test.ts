import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from '../useDebouncedValue';

describe('useDebouncedValue', () => {
  it('returns only the last value, once changes have stopped', () => {
    vi.useFakeTimers();
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value),
      { initialProps: { value: 'a' } }
    );
    expect(result.current).toBe('a');
    rerender({ value: 'ab' });
    wait(299);
    rerender({ value: 'abc' });
    wait(299);
    expect(result.current).toBe('a');
    wait(1);
    expect(result.current).toBe('abc');
  });

  it('uses a custom delay', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 50),
      { initialProps: { value: 1 } }
    );
    rerender({ value: 2 });
    act(() => void vi.advanceTimersByTime(50));
    expect(result.current).toBe(2);
  });
});
