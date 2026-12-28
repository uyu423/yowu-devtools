import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_KEYS } from '@/lib/storageKeys';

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

async function open(nav: object, prod = true) {
  const deleteCache = vi.fn().mockResolvedValue(true);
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
      { mode: 'shared' },
      expect.any(Function)
    );
    expect(deleteCache.mock.calls.flat()).toEqual([
      'tools-yowu-dev-cache',
      'image-cache',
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
