import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { ApiTesterState, HistoryItem } from '../types';
import { useApiHistory } from './useApiHistory';

const { history: HISTORY_KEY, favorites: FAVORITES_KEY } = STORAGE_KEYS.apiTester;

const request = (overrides: Partial<ApiTesterState> = {}): ApiTesterState => ({
  method: 'GET',
  url: 'https://api.test/users',
  queryParams: [],
  headers: [],
  body: { kind: 'none' },
  timeoutMs: 1000,
  followRedirects: true,
  credentials: 'omit',
  includeCookies: false,
  selectedMode: 'direct',
  activeTab: 'params',
  responseTab: 'body',
  ...overrides,
});

const stored = (key: string) => JSON.parse(localStorage.getItem(key)!);
const setup = () => renderHook(() => useApiHistory()).result;

describe('useApiHistory', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('does not quote damaged history in the console', () => {
    localStorage.setItem(HISTORY_KEY, 's3cret');
    expect(setup().current.history).toEqual([]);
    expect(vi.mocked(console.error).mock.calls).toEqual([
      [`Failed to read localStorage key "${HISTORY_KEY}"`],
    ]);
  });

  it('stores a request with its response summary and only the headers in use', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
    const result = setup();
    act(() => {
      result.current.addHistory(
        request({
          method: 'POST',
          headers: [
            { id: 'a', key: 'Accept', value: '*/*', enabled: true },
            { id: 'b', key: 'X-Off', value: '1', enabled: false },
            { id: 'c', key: '', value: '', enabled: true },
          ],
          body: { kind: 'text', text: 'hi' },
        }),
        { status: 201, statusText: 'Created', timingMs: 12 }
      );
    });

    const [item] = stored(HISTORY_KEY) as HistoryItem[];
    expect(item).toMatchObject({
      timestamp: 1700000000000,
      request: {
        method: 'POST',
        url: 'https://api.test/users',
        headers: [{ id: 'a', key: 'Accept', value: '*/*', enabled: true }],
        body: { kind: 'text', text: 'hi' },
      },
      response: { status: 201, statusText: 'Created', timingMs: 12 },
    });
    expect(result.current.getHistoryItem(item.id)).toEqual(item);
    expect(result.current.getHistoryItem('missing')).toBeUndefined();
  });

  it('keeps a request without a response', () => {
    const result = setup();
    act(() => void result.current.addHistory(request()));
    expect(result.current.history[0].response).toBeUndefined();
  });

  it('moves a repeated request to the top instead of listing it twice', () => {
    const result = setup();
    act(() => {
      result.current.addHistory(request({ url: 'https://api.test/a' }));
      result.current.addHistory(request({ url: 'https://api.test/b' }));
      result.current.addHistory(
        request({ url: 'https://api.test/a', method: 'POST' })
      );
      result.current.addHistory(request({ url: 'https://api.test/a' }));
    });
    expect(
      result.current.history.map(({ request: r }) => `${r.method} ${r.url}`)
    ).toEqual([
      'GET https://api.test/a',
      'POST https://api.test/a',
      'GET https://api.test/b',
    ]);
  });

  it('keeps the query that was sent and lists other queries separately', () => {
    const result = setup();
    const row = (value: string, enabled = true) => ({
      id: value,
      key: 'page',
      value,
      enabled,
    });
    act(() => {
      result.current.addHistory(request({ queryParams: [row('1')] }));
      result.current.addHistory(request({ queryParams: [row('2'), row('3', false)] }));
    });
    expect(result.current.history.map((item) => item.request.url)).toEqual([
      'https://api.test/users?page=2',
      'https://api.test/users?page=1',
    ]);
  });

  it('keeps star and name of a repeated request', () => {
    const result = setup();
    let id = '';
    act(() => {
      id = result.current.addHistory(request(), { status: 500 }).id;
      result.current.toggleFavorite(id);
      result.current.renameHistory(id, 'List users');
      result.current.addHistory(request({ url: 'https://api.test/b' }));
    });
    let repeated!: HistoryItem;
    act(() => {
      repeated = result.current.addHistory(request(), { status: 200 });
    });
    expect(result.current.history).toHaveLength(2);
    expect(result.current.history[0]).toEqual(repeated);
    expect(repeated).toMatchObject({
      id,
      name: 'List users',
      response: { status: 200 },
    });
    expect(result.current.isFavorite(id)).toBe(true);
    expect(stored(FAVORITES_KEY)).toEqual([id]);
  });

  it('keeps the 30 most recent requests', () => {
    const result = setup();
    act(() => {
      for (let i = 1; i <= 32; i++) {
        result.current.addHistory(request({ url: `https://api.test/${i}` }));
      }
    });
    const urls = result.current.history.map((item) => item.request.url);
    expect(urls).toHaveLength(30);
    expect(urls[0]).toBe('https://api.test/32');
    expect(urls[29]).toBe('https://api.test/3');
  });

  it('keeps starred requests in addition to the 30 most recent others', () => {
    const result = setup();
    const send = (name: string) =>
      result.current.addHistory(request({ url: `https://api.test/${name}` })).id;
    let starred = '';
    act(() => {
      starred = send('starred');
      send('plain');
    });
    act(() => result.current.toggleFavorite(starred));
    act(() => {
      for (let i = 1; i <= 30; i++) send(String(i));
    });
    const urls = result.current.history.map((item) => item.request.url);
    expect(urls).toHaveLength(31);
    expect(urls[0]).toBe('https://api.test/30');
    expect(urls[29]).toBe('https://api.test/1');
    expect(urls[30]).toBe('https://api.test/starred');
    expect(stored(HISTORY_KEY)).toHaveLength(31);

    // Without the star it is an old request like any other
    act(() => result.current.toggleFavorite(starred));
    act(() => void send('31'));
    expect(result.current.history).toHaveLength(30);
    expect(result.current.getHistoryItem(starred)).toBeUndefined();
  });

  it('respects a star that was set while the request was running', () => {
    const result = setup();
    let oldest = '';
    act(() => {
      oldest = result.current.addHistory(request({ url: 'https://api.test/0' })).id;
      for (let i = 1; i < 30; i++) {
        result.current.addHistory(request({ url: `https://api.test/${i}` }));
      }
    });
    // The page calls the function it had when the request was sent
    const { addHistory } = result.current;
    act(() => result.current.toggleFavorite(oldest));
    act(() => void addHistory(request({ url: 'https://api.test/30' })));
    expect(result.current.getHistoryItem(oldest)).toBeDefined();
    expect(result.current.history).toHaveLength(31);
  });

  it('toggles favorites and stores them', () => {
    const result = setup();
    act(() => result.current.toggleFavorite('x'));
    expect(result.current.isFavorite('x')).toBe(true);
    expect(stored(FAVORITES_KEY)).toEqual(['x']);

    act(() => result.current.toggleFavorite('x'));
    expect(result.current.isFavorite('x')).toBe(false);
    expect(stored(FAVORITES_KEY)).toEqual([]);
  });

  it('removes a request together with its favorite mark', () => {
    const result = setup();
    let id = '';
    act(() => {
      id = result.current.addHistory(request()).id;
      result.current.toggleFavorite(id);
    });
    act(() => result.current.removeHistory(id));
    expect(result.current.history).toEqual([]);
    expect(result.current.favorites.size).toBe(0);
  });

  it('clears everything except favorites', () => {
    const result = setup();
    let id = '';
    act(() => {
      id = result.current.addHistory(request({ url: 'https://api.test/a' })).id;
      result.current.addHistory(request({ url: 'https://api.test/b' }));
      result.current.toggleFavorite(id);
    });
    act(() => result.current.clearHistory());
    expect(result.current.history.map((item) => item.id)).toEqual([id]);
    expect(result.current.isFavorite(id)).toBe(true);
  });

  it('renames one request and drops the name when it is emptied', () => {
    const result = setup();
    let id = '';
    act(() => {
      id = result.current.addHistory(request({ url: 'https://api.test/a' })).id;
      result.current.addHistory(request({ url: 'https://api.test/b' }));
    });
    act(() => result.current.renameHistory(id, 'List users'));
    expect(result.current.history.map((item) => item.name)).toEqual([
      undefined,
      'List users',
    ]);
    act(() => result.current.renameHistory(id, ''));
    expect(result.current.getHistoryItem(id)?.name).toBeUndefined();
  });

  it('searches name, URL and method without regard to case', () => {
    const result = setup();
    act(() => {
      const { id } = result.current.addHistory(
        request({ url: 'https://api.test/a' })
      );
      result.current.addHistory(
        request({ url: 'https://api.test/orders', method: 'DELETE' })
      );
      result.current.renameHistory(id, 'List Users');
    });
    const search = (term: string) =>
      result.current.searchHistory(term).map((item) => item.request.url);
    expect(search('list us')).toEqual(['https://api.test/a']);
    expect(search('ORDERS')).toEqual(['https://api.test/orders']);
    expect(search('delete')).toEqual(['https://api.test/orders']);
    expect(search('nothing')).toEqual([]);
    expect(search('  ')).toHaveLength(2);
  });

  it('restores history and favorites from an earlier visit', () => {
    const first = setup();
    act(() => {
      const { id } = first.current.addHistory(request());
      first.current.toggleFavorite(id);
    });
    const second = setup();
    expect(second.current.history).toEqual(first.current.history);
    expect(second.current.isFavorite(first.current.history[0].id)).toBe(true);
  });

  it('starts empty when the stored data is broken', () => {
    localStorage.setItem(HISTORY_KEY, '{');
    localStorage.setItem(FAVORITES_KEY, '{');
    const result = setup();
    expect(result.current.history).toEqual([]);
    expect(result.current.favorites.size).toBe(0);
  });

  it.each(['null', '{}', '"text"', '[null, {"id":"x"}]'])(
    'starts empty when the stored history is %s',
    (value) => {
      localStorage.setItem(HISTORY_KEY, value);
      const result = setup();
      expect(result.current.history).toEqual([]);
      act(() => void result.current.addHistory(request()));
      expect(result.current.history).toHaveLength(1);
    }
  );

  it('keeps working in memory when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const result = setup();
    act(() => {
      const { id } = result.current.addHistory(request());
      result.current.toggleFavorite(id);
    });
    expect(result.current.history).toHaveLength(1);
    expect(result.current.favorites.size).toBe(1);
  });
});
