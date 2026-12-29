import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChunkLoader } from './chunkLoader';
import { SESSION_KEYS } from './storageKeys';

const reload = vi.fn();
const server = vi.fn<typeof fetch>();
const missing = new TypeError('Failed to fetch dynamically imported module');
const always = () => true;

const controlledBy = (controller: object | null) =>
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { controller },
  });

/** A page of this tab: after a reload there is a new loader with no memory */
const openPage = (...answers: (string | Error)[]) => {
  const fetchChunk = vi.fn<(key: string) => Promise<string>>();
  for (const answer of answers) {
    if (typeof answer === 'string') fetchChunk.mockResolvedValueOnce(answer);
    else fetchChunk.mockRejectedValueOnce(answer);
  }
  return { fetchChunk, loader: createChunkLoader('test', fetchChunk) };
};

beforeEach(() => {
  vi.useFakeTimers();
  reload.mockReset();
  server.mockReset().mockResolvedValue(new Response('page'));
  vi.stubGlobal('location', { pathname: '/ko-KR/json/', reload });
  vi.stubGlobal('fetch', server);
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('load', () => {
  it('fetches a chunk once and tells the listeners', async () => {
    const { loader, fetchChunk } = openPage('code');
    const listener = vi.fn(() => loader.get('a'));
    const unsubscribe = loader.subscribe(listener);
    expect(loader.get('a')).toBeUndefined();
    expect(await Promise.all([loader.load('a'), loader.load('a')])).toEqual([
      'code',
      'code',
    ]);
    expect(await loader.load('a')).toBe('code');
    expect(fetchChunk).toHaveBeenCalledExactlyOnceWith('a');
    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveReturnedWith('code');

    unsubscribe();
    fetchChunk.mockResolvedValue('other');
    await loader.load('b');
    expect(listener).toHaveBeenCalledOnce();
  });

  it('tries again after a short time', async () => {
    const { loader, fetchChunk } = openPage(missing, 'code');
    const loaded = loader.load('a');
    await vi.advanceTimersByTimeAsync(500);
    expect(fetchChunk).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(500);
    expect(await loaded).toBe('code');
  });

  it('gives up after two attempts, until it is asked again', async () => {
    const { loader, fetchChunk } = openPage(missing, missing, 'code');
    const failed = expect(loader.load('a')).rejects.toBe(missing);
    await vi.advanceTimersByTimeAsync(60_000);
    await failed;
    expect(fetchChunk).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();
    expect(await loader.load('a')).toBe('code');
  });

  it('ignores a failure when it only prepares something', async () => {
    const { loader, fetchChunk } = openPage(missing, missing, 'code');
    // An unhandled rejection would fail the test run
    loader.preload('a');
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchChunk).toHaveBeenCalledTimes(2);
    loader.preload('a');
    await vi.advanceTimersByTimeAsync(0);
    expect(loader.get('a')).toBe('code');
  });
});

describe('recover', () => {
  it('reloads the page once, not in a loop', async () => {
    expect(await openPage().loader.recover('a', always)).toBe(true);
    expect(reload).toHaveBeenCalledOnce();

    // The same or another chunk is still missing after the reload
    for (const key of ['a', 'b', 'a']) {
      expect(await openPage().loader.recover(key, always)).toBe(false);
    }
    expect(reload).toHaveBeenCalledOnce();
  });

  it('may reload again after the chunk could be loaded, but no other one', async () => {
    await openPage().loader.recover('a', always);
    const { loader } = openPage('texts', 'code');
    await loader.load('b');
    expect(await loader.recover('a', always)).toBe(false);
    await loader.load('a');
    expect(await loader.recover('a', always)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('reloads once for two chunks that fail at the same time', async () => {
    const { loader } = openPage();
    const results = await Promise.all([
      loader.recover('a', always),
      loader.recover('b', always),
    ]);
    expect(results).toEqual([true, false]);
    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['is not reachable', () => Promise.reject(missing)],
    ['has an error', async () => new Response('', { status: 503 })],
  ])('keeps the page when the server %s', async (_, answer) => {
    server.mockImplementation(answer);
    const { loader } = openPage();
    expect(await loader.recover('a', always)).toBe(false);
    expect(server).toHaveBeenCalledWith('/ko-KR/json/', { cache: 'no-store' });
    expect(reload).not.toHaveBeenCalled();

    // This was no reload, so there can be one when the server is back
    server.mockResolvedValue(new Response('page'));
    expect(await loader.recover('a', always)).toBe(true);
  });

  it('needs no server when the service worker has the page', async () => {
    controlledBy({});
    server.mockRejectedValue(missing);
    expect(await openPage().loader.recover('a', always)).toBe(true);
    expect(server).not.toHaveBeenCalled();
  });

  it('asks the server when there is no active service worker', async () => {
    controlledBy(null);
    server.mockRejectedValue(missing);
    expect(await openPage().loader.recover('a', always)).toBe(false);
  });

  it('asks the server when the browser blocks the service worker', async () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      get: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
    expect(await openPage().loader.recover('a', always)).toBe(true);
    expect(server).toHaveBeenCalledOnce();
  });

  it('does not reload when the user has moved on in the meantime', async () => {
    let isOpen = true;
    const { loader } = openPage();
    const recovered = loader.recover('a', () => isOpen);
    isOpen = false;
    expect(await recovered).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(SESSION_KEYS.chunkReload)).toBeNull();
  });

  it('does not reload when it could not remember it', async () => {
    const { loader } = openPage('code');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(await loader.recover('a', always)).toBe(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(await loader.recover('a', always)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    // Loading works without storage
    expect(await loader.load('a')).toBe('code');
  });
});
