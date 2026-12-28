import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createUpdateController } from './updateController';

class FakeWorker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn();
  finishInstall() {
    this.state = 'installed';
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn().mockResolvedValue(undefined);
  /** A new version was found on the server and starts downloading */
  find() {
    const worker = new FakeWorker();
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
    return {
      worker,
      finish: () => {
        this.installing = null;
        this.waiting = worker;
        worker.finishInstall();
      },
    };
  }
}

function setup({ controlled = true, autoApply = true, waiting = false } = {}) {
  const registration = new FakeRegistration();
  if (waiting) registration.waiting = new FakeWorker();
  const container = Object.assign(new EventTarget(), {
    controller: controlled ? {} : null,
    register: vi.fn().mockResolvedValue(registration),
  });
  const reload = vi.fn();
  let time = 0;
  const controller = createUpdateController({
    serviceWorker: container as unknown as ServiceWorkerContainer,
    reload,
    canAutoApply: async () => autoApply,
    now: () => time,
  });
  return {
    controller,
    registration,
    reload,
    advance: (ms: number) => (time += ms),
    takeControl: () => container.dispatchEvent(new Event('controllerchange')),
  };
}

describe('createUpdateController', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('reports offline readiness, not an update, on the first install', async () => {
    const { controller, registration, takeControl } = setup({
      controlled: false,
    });
    await controller.start('/sw.js');
    registration.find().finish();
    takeControl();
    expect(controller.getState()).toMatchObject({
      status: 'idle',
      offlineReady: true,
    });
  });

  it('announces an update only after it finished downloading', async () => {
    const { controller, registration } = setup();
    await controller.start('/sw.js');
    const update = registration.find();
    expect(controller.getState().status).toBe('idle');
    update.finish();
    expect(controller.getState().status).toBe('ready');
  });

  it('activates the waiting worker and reloads once it takes control', async () => {
    const { controller, registration, reload, takeControl } = setup();
    await controller.start('/sw.js');
    const update = registration.find();
    update.finish();
    controller.apply();
    controller.apply();
    expect(update.worker.postMessage).toHaveBeenCalledExactlyOnceWith({
      type: 'SKIP_WAITING',
    });
    expect(reload).not.toHaveBeenCalled();
    takeControl();
    vi.runOnlyPendingTimers();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('reloads after a timeout when the worker never takes control', async () => {
    const { controller, registration, reload } = setup();
    await controller.start('/sw.js');
    registration.find().finish();
    controller.apply();
    vi.advanceTimersByTime(5000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('applies an update left waiting from an earlier session', async () => {
    const { controller, registration } = setup({ waiting: true });
    await controller.start('/sw.js');
    expect(registration.waiting!.postMessage).toHaveBeenCalledOnce();
    expect(controller.getState().status).toBe('applying');
  });

  it('asks instead when switching automatically is not safe', async () => {
    const { controller, registration } = setup({
      waiting: true,
      autoApply: false,
    });
    await controller.start('/sw.js');
    expect(registration.waiting!.postMessage).not.toHaveBeenCalled();
    expect(controller.getState().status).toBe('ready');
  });

  it('never reloads a tab that did not ask for the update', async () => {
    const { controller, reload, takeControl } = setup();
    await controller.start('/sw.js');
    takeControl();
    expect(reload).not.toHaveBeenCalled();
    expect(controller.getState().status).toBe('reload');
    controller.apply();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('shows a dismissed prompt again only for a newer version', async () => {
    const { controller, registration } = setup();
    await controller.start('/sw.js');
    registration.find().finish();
    controller.dismiss();
    expect(controller.getState().dismissed).toBe(true);
    registration.find().finish();
    expect(controller.getState()).toMatchObject({
      status: 'ready',
      dismissed: false,
    });
  });

  it('throttles checks and survives a failing one', async () => {
    const { controller, registration, advance } = setup();
    await controller.start('/sw.js');
    await controller.check();
    expect(registration.update).toHaveBeenCalledOnce();
    advance(60_000);
    registration.update.mockRejectedValueOnce(new TypeError('offline'));
    await expect(controller.check()).resolves.toBeUndefined();
    await controller.check();
    expect(registration.update).toHaveBeenCalledTimes(2);
  });

  it('checks on start, when the app becomes visible or goes back online', async () => {
    const { controller, registration, advance } = setup();
    await controller.start('/sw.js');
    advance(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    advance(60_000);
    window.dispatchEvent(new Event('online'));
    expect(registration.update).toHaveBeenCalledTimes(3);
  });

  it('notifies subscribers until they unsubscribe', () => {
    const { controller } = setup();
    const listener = vi.fn();
    const unsubscribe = controller.subscribe(listener);
    controller.dismiss();
    unsubscribe();
    controller.dismiss();
    expect(listener).toHaveBeenCalledOnce();
  });
});
