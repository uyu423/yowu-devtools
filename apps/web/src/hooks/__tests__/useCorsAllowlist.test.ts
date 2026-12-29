import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { getOrigin, useCorsAllowlist } from '../useCorsAllowlist';

const KEY = STORAGE_KEYS.apiTester.corsAllowlist;
const stored = () => JSON.parse(localStorage.getItem(KEY)!);
const setup = () => renderHook(() => useCorsAllowlist()).result;

describe('useCorsAllowlist', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('allows every path of an added origin, but not other origins', () => {
    const result = setup();
    act(() => result.current.addOrigins(['https://api.test/users?id=1']));
    expect(stored()).toEqual(['https://api.test']);
    expect(result.current.isAllowed('https://api.test/orders')).toBe(true);
    expect(result.current.isAllowed('http://api.test/orders')).toBe(false);
    expect(result.current.isAllowed('https://api.test:8443/')).toBe(false);
    expect(result.current.isAllowed('https://api.test.evil.example/')).toBe(false);
  });

  it('ignores text that is not a URL', () => {
    const result = setup();
    act(() => result.current.addOrigins(['api.test']));
    expect(result.current.allowedOrigins.size).toBe(0);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current.isAllowed('api.test')).toBe(false);
    expect(getOrigin('api.test')).toBeNull();
  });

  it('returns the origin of a URL including its port', () => {
    expect(getOrigin('http://localhost:3000/a')).toBe('http://localhost:3000');
  });

  it('adds several origins, removes one and clears all of them', () => {
    const result = setup();
    act(() =>
      result.current.addOrigins(['https://a.test', 'https://b.test', 'https://c.test', 'https://a.test/x'])
    );
    expect(stored()).toEqual(['https://a.test', 'https://b.test', 'https://c.test']);
    act(() => result.current.removeOrigin('https://a.test'));
    expect(stored()).toEqual(['https://b.test', 'https://c.test']);
    act(() => result.current.clearAllowlist());
    expect(stored()).toEqual([]);
  });

  it('remembers origins from an earlier visit', () => {
    localStorage.setItem(KEY, '["https://api.test"]');
    expect(setup().current.isAllowed('https://api.test/x')).toBe(true);
  });

  it('starts empty when the stored list is broken', () => {
    localStorage.setItem(KEY, '[');
    expect(setup().current.allowedOrigins.size).toBe(0);
  });

  it('keeps working in memory when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const result = setup();
    act(() => result.current.addOrigins(['https://api.test']));
    expect(result.current.isAllowed('https://api.test')).toBe(true);
  });
});
