import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_MATCHES, useTextSearch } from '../useTextSearch';

const setup = (text: string, query: string) =>
  renderHook(({ text, query }) => useTextSearch(text, query), {
    initialProps: { text, query },
  });

describe('useTextSearch', () => {
  it('finds text without regard to case, literally and without overlaps', () => {
    const { result, rerender } = setup('A.a a.A a-a aaa', 'a.a');
    expect(result.current.search).toMatchObject({ length: 3, matches: [0, 4] });
    rerender({ text: 'aaaaa', query: 'aa' });
    expect(result.current.search.matches).toEqual([0, 2]);
  });

  it.each(['', '  '])('finds nothing for %j', (query) => {
    const { result } = setup('a  b', query);
    expect(result.current).toMatchObject({ count: 0, position: 0, isSearching: false });
    expect(result.current.search.current).toBeNull();
  });

  it('accepts a whole document as the query', () => {
    // As a regular expression this would be too large
    const document = 'a'.repeat(400_000);
    const { result } = setup(`${document}b${document}`, document);
    expect(result.current.search.matches).toEqual([0, 400_001]);
  });

  it('steps through the matches in a circle', () => {
    const { result } = setup('x x x', 'x');
    const seen = [result.current.position];
    for (const step of [1, 1, 1, -1, -1] as const) {
      act(() => result.current.move(step));
      seen.push(result.current.position);
    }
    expect(seen).toEqual([1, 2, 3, 1, 3, 2]);
    expect(result.current.search.current?.start).toBe(2);
  });

  it('asks to show a match for a new query and each step, not for the first query', () => {
    const { result, rerender } = setup('ab ab', 'a');
    const request = () => result.current.search.current?.request;
    expect(request()).toBe(0);
    rerender({ text: 'ab ab', query: 'b' });
    expect(request()).toBe(1);
    act(() => result.current.move(1));
    expect(request()).toBe(2);
    rerender({ text: 'ab ab ab', query: 'b' });
    expect(request()).toBe(2);
  });

  it('starts again with a new query and stays in range with a shorter text', () => {
    const { result, rerender } = setup('a a a b', 'a');
    act(() => result.current.move(-1));
    expect(result.current.position).toBe(3);
    rerender({ text: 'a a', query: 'a' });
    expect(result.current.position).toBe(2);
    act(() => result.current.move(-1));
    expect(result.current.position).toBe(1);
    rerender({ text: 'b a b', query: 'b' });
    expect(result.current.position).toBe(1);
  });
});

describe('long text', () => {
  beforeEach(() => void vi.useFakeTimers());
  const settle = () => act(() => vi.runAllTimers());

  it('is searched in the background, also across the parts', () => {
    // One match lies on the border of the first million characters
    const text = `needle${'.'.repeat(999_991)}needle${'.'.repeat(1_500_000)}Needle`;
    const { result, rerender } = setup(text, 'needle');
    expect(result.current).toMatchObject({ isSearching: true, count: 0 });
    settle();
    expect(result.current.isSearching).toBe(false);
    expect(result.current.search.matches).toEqual([0, 999_997, 2_500_003]);

    rerender({ text, query: 'missing' });
    expect(result.current).toMatchObject({ isSearching: true, count: 0 });
    settle();
    expect(result.current).toMatchObject({ isSearching: false, count: 0 });
  });

  it('counts no match twice where the parts meet', () => {
    const { result } = setup('a'.repeat(1_000_001), 'a'.repeat(400_000));
    settle();
    expect(result.current.search.matches).toEqual([0, 400_000]);
  });

  it('searches only for the last of several queries', () => {
    const { result, rerender } = setup(' '.repeat(1_000_000) + 'abc', 'a');
    rerender({ text: ' '.repeat(1_000_000) + 'abc', query: 'abc' });
    expect(vi.getTimerCount()).toBe(1);
    settle();
    expect(result.current.search).toMatchObject({ length: 3, matches: [1_000_000] });
  });

  it('stops at the maximum', () => {
    const { result } = setup('a'.repeat(MAX_MATCHES + 5), 'a');
    settle();
    expect(result.current.count).toBe(MAX_MATCHES);
  });
});
