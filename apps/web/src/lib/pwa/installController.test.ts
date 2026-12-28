import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstallController } from './installController';

function offerInstall(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome }),
    }
  );
  window.dispatchEvent(event);
  return event;
}

describe('createInstallController', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => void vi.useRealTimers());

  it('keeps the browser prompt and uses it once', async () => {
    const controller = createInstallController();
    expect(controller.getState().canInstall).toBe(false);
    const event = offerInstall();
    expect(event.defaultPrevented).toBe(true);
    expect(controller.getState().canInstall).toBe(true);
    await controller.install();
    await controller.install();
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(controller.getState()).toEqual({
      canInstall: false,
      dismissed: false,
    });
  });

  it('remembers a dismissal for 90 days', async () => {
    vi.useFakeTimers({ now: 0 });
    const controller = createInstallController();
    offerInstall('dismissed');
    await controller.install();
    expect(controller.getState().dismissed).toBe(true);
    expect(createInstallController().getState().dismissed).toBe(true);
    vi.setSystemTime(91 * 24 * 60 * 60 * 1000);
    expect(createInstallController().getState().dismissed).toBe(false);
  });

  it('stops offering once the app is installed', () => {
    const controller = createInstallController();
    const listener = vi.fn();
    controller.subscribe(listener);
    offerInstall();
    window.dispatchEvent(new Event('appinstalled'));
    expect(controller.getState().canInstall).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
