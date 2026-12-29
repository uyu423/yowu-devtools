import { act, renderHook } from '@testing-library/react';
import { compressToEncodedURIComponent } from 'lz-string';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { DEFAULT_STATE } from '../constants';
import type { ApiDiffState } from '../types';
import { decodeShare, encodeShare, useHistory } from '.';

const KEY = STORAGE_KEYS.apiDiff.history;
const state = (overrides: Partial<ApiDiffState> = {}): ApiDiffState => ({
  ...DEFAULT_STATE,
  path: '/users',
  params: [],
  headers: [],
  domainA: 'https://a.dev',
  domainB: 'https://b.dev',
  ...overrides,
});
const stored = () => JSON.parse(localStorage.getItem(KEY)!);

describe('encodeShare and decodeShare', () => {
  it('round-trips the request and leaves out blank rows and responses', () => {
    const decoded = decodeShare(
      encodeShare(
        state({
          method: 'POST',
          body: '{"이름":"값"}',
          params: [
            { id: '1', key: 'a', value: '' },
            { id: '2', key: ' ', value: '' },
          ],
          headers: [
            { id: '3', key: '', value: 'only value' },
            { id: '4', key: '', value: '' },
          ],
          responseA: {
            ok: true,
            status: 200,
            elapsedMs: 1,
            sizeBytes: 1,
            headers: {},
            rawBody: 'secret',
          },
        })
      )
    );
    expect(decoded).toEqual({
      method: 'POST',
      path: '/users',
      params: [{ id: '1', key: 'a', value: '' }],
      headers: [{ id: '3', key: '', value: 'only value' }],
      body: '{"이름":"값"}',
      domainA: 'https://a.dev',
      domainB: 'https://b.dev',
    });
  });

  it('returns null for an empty or damaged string', () => {
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('not-a-share-string')).toBeNull();
    expect(decodeShare(compressToEncodedURIComponent('{"path":'))).toBeNull();
  });
});

describe('useHistory', () => {
  it('stores new requests first with a readable name', () => {
    const { result } = renderHook(() => useHistory());
    act(() => result.current.addItem(state()));
    act(() =>
      result.current.addItem(
        state({
          method: 'DELETE',
          path: '/' + 'x'.repeat(40),
          params: [
            { id: '1', key: 'a', value: '1' },
            { id: '2', key: 'b', value: '2' },
            { id: '3', key: '', value: 'skip' },
          ],
        })
      )
    );
    const names = [`DELETE /${'x'.repeat(29)}...?a=1&b=2`, 'GET /users'];
    expect(result.current.items.map((i) => i.name)).toEqual(names);
    expect(stored().items.map((i: { name: string }) => i.name)).toEqual(names);
  });

  it('moves a repeated request to the top instead of duplicating it', () => {
    const { result } = renderHook(() => useHistory());
    act(() => result.current.addItem(state({ path: '/one' })));
    act(() => result.current.addItem(state({ path: '/two' })));
    act(() => result.current.addItem(state({ path: '/one' })));
    expect(result.current.items.map((i) => i.name)).toEqual(['GET /one', 'GET /two']);
  });

  it('keeps the 30 newest requests', () => {
    const { result } = renderHook(() => useHistory());
    for (let i = 1; i <= 32; i++) {
      act(() => result.current.addItem(state({ path: `/${i}` })));
    }
    expect(result.current.items).toHaveLength(30);
    expect(result.current.items[0].name).toBe('GET /32');
    expect(result.current.items[29].name).toBe('GET /3');
  });

  it('deletes one item, then clears the rest, in storage too', () => {
    const { result } = renderHook(() => useHistory());
    act(() => result.current.addItem(state({ path: '/one' })));
    act(() => result.current.addItem(state({ path: '/two' })));
    act(() => result.current.deleteItem(result.current.items[0].id));
    expect(stored().items.map((i: { name: string }) => i.name)).toEqual(['GET /one']);
    act(() => result.current.clearAll());
    expect(result.current.items).toEqual([]);
    expect(stored().items).toEqual([]);
  });

  it('restores items from storage and loads their request', () => {
    const first = renderHook(() => useHistory());
    act(() => first.result.current.addItem(state({ method: 'PUT', path: '/saved' })));
    first.unmount();

    const { result } = renderHook(() => useHistory());
    expect(result.current.items).toHaveLength(1);
    expect(result.current.loadItem(result.current.items[0])).toMatchObject({
      method: 'PUT',
      path: '/saved',
    });
    expect(
      result.current.loadItem({ id: 'x', ts: 0, name: 'broken', share: '' })
    ).toBeNull();
  });

  it('starts empty when storage is damaged or has an old version', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(KEY, '{broken');
    expect(renderHook(() => useHistory()).result.current.items).toEqual([]);
    // A parse error would quote the stored requests
    expect(log.mock.calls).toEqual([[`Failed to read localStorage key "${KEY}"`]]);
    localStorage.setItem(KEY, JSON.stringify({ version: 1, items: [{ id: 'old' }] }));
    expect(renderHook(() => useHistory()).result.current.items).toEqual([]);
  });

  it('does not replace the history of a newer version', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const newer = '{"version":3,"requests":[]}';
    localStorage.setItem(KEY, newer);
    const { result } = renderHook(() => useHistory());
    act(() => result.current.addItem(state()));
    expect(result.current.items.map((i) => i.name)).toEqual(['GET /users']);
    expect(localStorage.getItem(KEY)).toBe(newer);
  });

  it('does not bring back an entry that was deleted during a request', () => {
    const { result } = renderHook(() => useHistory());
    act(() => result.current.addItem(state({ path: '/one' })));
    // The page calls the function it had when the request was sent
    const { addItem } = result.current;
    act(() => result.current.deleteItem(result.current.items[0].id));
    act(() => addItem(state({ path: '/two' })));
    expect(result.current.items.map((i) => i.name)).toEqual(['GET /two']);
    expect(stored().items.map((i: { name: string }) => i.name)).toEqual(['GET /two']);
  });

  it('keeps requests that another tab has added', () => {
    const here = renderHook(() => useHistory()).result;
    const there = renderHook(() => useHistory()).result;
    act(() => there.current.addItem(state({ path: '/there' })));
    act(() => here.current.addItem(state({ path: '/here' })));
    expect(stored().items.map((i: { name: string }) => i.name)).toEqual([
      'GET /here',
      'GET /there',
    ]);
  });

  it('keeps working in memory when storage is full', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() => useHistory());
    act(() => result.current.addItem(state()));
    expect(result.current.items.map((i) => i.name)).toEqual(['GET /users']);
  });
});
