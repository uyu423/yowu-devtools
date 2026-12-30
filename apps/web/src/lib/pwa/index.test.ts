import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_KEYS } from '@/lib/storageKeys';
import { blockStorage, fillStorage } from '@/test/brokenStorage';

const TAB_LOCK = 'yowu-devtools:tab';
const START = Date.UTC(2026, 0, 1);

function fakeServiceWorker() {
  const waiting = { postMessage: vi.fn() };
  const registration = Object.assign(new EventTarget(), {
    waiting,
    installing: null,
    update: vi.fn().mockResolvedValue(undefined),
  });
  const container = Object.assign(new EventTarget(), {
    controller: {},
    register: vi.fn().mockResolvedValue(registration),
  });
  return { waiting, container };
}

function fakeLocks(openTabs: number) {
  const held = Array.from({ length: openTabs }, () => ({ name: TAB_LOCK }));
  return {
    request: vi.fn(() => new Promise(() => {})),
    query: vi
      .fn()
      .mockResolvedValue({ held: [...held, { name: 'something else' }] }),
  };
}

async function open(
  nav: object,
  prod = true,
  deleteCache = vi.fn().mockResolvedValue(true)
) {
  const reload = vi.fn();
  vi.stubGlobal('navigator', nav);
  vi.stubGlobal('caches', { delete: deleteCache });
  vi.stubGlobal('location', { reload });
  vi.stubEnv('PROD', prod);
  vi.resetModules();
  const pwa = await import('./index');
  pwa.startPwa();
  await vi.advanceTimersByTimeAsync(0);
  return { ...pwa, deleteCache, reload };
}

describe('startPwa', () => {
  beforeEach(() => void vi.useFakeTimers({ now: START }));
  afterEach(() => {
    vi.clearAllTimers();
    vi.unstubAllEnvs();
  });

  it('does nothing without service worker support', async () => {
    const { updateController, deleteCache } = await open({});
    expect(updateController).toBeNull();
    expect(deleteCache).not.toHaveBeenCalled();
  });

  it('does not register during development', async () => {
    const { container } = fakeServiceWorker();
    await open({ serviceWorker: container }, false);
    expect(container.register).not.toHaveBeenCalled();
  });

  it('registers the worker, marks the tab as open and removes old caches', async () => {
    const { container } = fakeServiceWorker();
    const locks = fakeLocks(1);
    const { deleteCache } = await open({ serviceWorker: container, locks });
    expect(container.register).toHaveBeenCalledExactlyOnceWith(
      '/sw.js',
      expect.anything()
    );
    expect(locks.request).toHaveBeenCalledExactlyOnceWith(
      TAB_LOCK,
      { mode: 'shared', signal: expect.any(AbortSignal) },
      expect.any(Function)
    );
    expect(deleteCache.mock.calls.flat()).toEqual([
      'tools-yowu-dev-cache',
      'image-cache',
      'font-cache',
    ]);
  });

  it('holds the tab lock for as long as the page lives', async () => {
    const { container } = fakeServiceWorker();
    const locks = fakeLocks(1);
    await open({ serviceWorker: container, locks });
    const [, , hold] = locks.request.mock.calls[0] as unknown as [
      string,
      object,
      () => Promise<void>,
    ];
    const released = vi.fn();
    void hold().then(released, released);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(released).not.toHaveBeenCalled();
  });

  describe('in the back/forward cache', () => {
    /** Lock manager shared by all tabs, following the Web Locks specification */
    function lockManager() {
      const held: { name: string }[] = [];
      const waiting: (() => void)[] = [];
      let isBlocked = false;
      const request = (
        name: string,
        { signal }: { signal: AbortSignal },
        callback: () => unknown
      ) =>
        new Promise((resolve, reject) => {
          const grant = async () => {
            signal.removeEventListener('abort', drop);
            const lock = { name };
            held.push(lock);
            const result = await callback();
            held.splice(held.indexOf(lock), 1);
            resolve(result);
          };
          const drop = () => {
            waiting.splice(waiting.indexOf(grant), 1);
            reject(signal.reason);
          };
          signal.addEventListener('abort', drop);
          if (isBlocked) waiting.push(grant);
          else void grant();
        });
      return {
        held,
        waiting,
        locks: { request, query: async () => ({ held: [...held] }) },
        /** Requests have to wait, as behind an exclusive lock */
        block: () => void (isBlocked = true),
        unblock: () => {
          isBlocked = false;
          waiting.splice(0).forEach((grant) => grant());
        },
      };
    }
    const firePage = async (type: 'pagehide' | 'pageshow', persisted: boolean) => {
      window.dispatchEvent(Object.assign(new Event(type), { persisted }));
      await vi.advanceTimersByTimeAsync(0);
    };
    const openPage = (locks: object) => {
      const { container, waiting } = fakeServiceWorker();
      return open({ serviceWorker: container, locks }).then((pwa) => ({ ...pwa, waiting }));
    };

    it('does not count as an open tab, so the next page applies the update', async () => {
      const { held, locks } = lockManager();
      await openPage(locks);
      expect(held).toEqual([{ name: TAB_LOCK }]);
      await firePage('pagehide', true);
      expect(held).toEqual([]);

      sessionStorage.clear();
      const next = await openPage(locks);
      expect(next.waiting.postMessage).toHaveBeenCalledOnce();
    });

    it('counts again when the page returns, each time', async () => {
      const { held, locks } = lockManager();
      await openPage(locks);
      for (let visit = 0; visit < 2; visit++) {
        await firePage('pagehide', true);
        expect(held).toHaveLength(0);
        await firePage('pageshow', true);
        expect(held).toHaveLength(1);
      }
    });

    it('takes no second lock when the page is shown for the first time', async () => {
      const { held, locks } = lockManager();
      await openPage(locks);
      await firePage('pageshow', false);
      expect(held).toHaveLength(1);
    });

    it('drops a request that is still waiting when the page is left', async () => {
      const { held, waiting, locks, block, unblock } = lockManager();
      block();
      await openPage(locks);
      expect(waiting).toHaveLength(1);
      await firePage('pagehide', true);
      expect(waiting).toHaveLength(0);
      unblock();
      expect(held).toHaveLength(0);
    });

    it('gives the lock back at once when it is granted too late', async () => {
      const request = vi.fn(() => new Promise(() => {}));
      await openPage({ request, query: async () => ({ held: [] }) });
      await firePage('pagehide', true);
      const [, , hold] = request.mock.calls[0] as unknown as [string, object, () => unknown];
      expect(hold()).toBeUndefined();
    });
  });

  it('switches to a waiting update in the only tab and reloads', async () => {
    const { container, waiting } = fakeServiceWorker();
    const { updateController, reload } = await open({
      serviceWorker: container,
      locks: fakeLocks(1),
    });
    expect(waiting.postMessage).toHaveBeenCalledOnce();
    expect(updateController!.getState().status).toBe('applying');
    expect(sessionStorage.getItem(SESSION_KEYS.pwa.autoAppliedAt)).toBe(
      String(START)
    );
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['another tab is open', fakeLocks(2)],
    ['open tabs cannot be counted', undefined],
    [
      'an update was applied less than a minute ago',
      fakeLocks(1),
      START - 59_000,
    ],
  ])('asks first when %s', async (_, locks, lastApplied?: number) => {
    if (lastApplied) {
      sessionStorage.setItem(
        SESSION_KEYS.pwa.autoAppliedAt,
        String(lastApplied)
      );
    }
    const { container, waiting } = fakeServiceWorker();
    const { updateController } = await open({ serviceWorker: container, locks });
    expect(waiting.postMessage).not.toHaveBeenCalled();
    expect(updateController!.getState().status).toBe('ready');
  });

  it('asks first when the browser refuses to list the open tabs', async () => {
    const { container, waiting } = fakeServiceWorker();
    const query = vi.fn().mockRejectedValue(new DOMException('no', 'SecurityError'));
    const { updateController } = await open({
      serviceWorker: container,
      locks: { ...fakeLocks(1), query },
    });
    expect(waiting.postMessage).not.toHaveBeenCalled();
    expect(updateController!.getState().status).toBe('ready');
  });

  it.each([
    ['blocked', blockStorage],
    ['full', fillStorage],
  ])(
    'asks first when the storage is %s, because it could reload in a loop',
    async (_, breakStorage) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      breakStorage();
      const { container, waiting } = fakeServiceWorker();
      const { updateController } = await open({
        serviceWorker: container,
        locks: fakeLocks(1),
      });
      expect(waiting.postMessage).not.toHaveBeenCalled();
      expect(updateController!.getState().status).toBe('ready');
    }
  );

  it('works without updates when the service worker is blocked too', async () => {
    const nav = {
      get serviceWorker(): never {
        throw new DOMException('no', 'SecurityError');
      },
    };
    expect((await open(nav)).updateController).toBeNull();
  });

  it('ignores that old caches cannot be deleted', async () => {
    const { container } = fakeServiceWorker();
    // An unhandled rejection would fail the test run
    const deleteCache = vi
      .fn()
      .mockRejectedValue(new DOMException('no', 'SecurityError'));
    const { updateController } = await open({ serviceWorker: container }, true, deleteCache);
    expect(deleteCache).toHaveBeenCalled();
    expect(updateController!.getState().status).toBe('ready');
  });

  it('switches automatically again after a minute', async () => {
    sessionStorage.setItem(
      SESSION_KEYS.pwa.autoAppliedAt,
      String(START - 60_000)
    );
    const { container, waiting } = fakeServiceWorker();
    const locks = { ...fakeLocks(0), query: vi.fn().mockResolvedValue({}) };
    await open({ serviceWorker: container, locks });
    expect(waiting.postMessage).toHaveBeenCalledOnce();
  });

  it('keeps the app usable when registration fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = fakeServiceWorker();
    const failure = new Error('blocked');
    container.register.mockRejectedValue(failure);
    const { updateController } = await open({ serviceWorker: container });
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.any(String), failure);
    expect(updateController!.getState().status).toBe('idle');
  });
});
