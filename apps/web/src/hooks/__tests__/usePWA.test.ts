import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UpdateController } from '@/lib/pwa/updateController';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useAppInstall, useAppUpdate, useOnline } from '../usePWA';

const pwa = vi.hoisted(() => ({
  updateController: null as UpdateController | null,
}));
vi.mock('@/lib/pwa', async () => {
  const { createInstallController } = await import(
    '@/lib/pwa/installController'
  );
  return {
    installController: createInstallController(),
    get updateController() {
      return pwa.updateController;
    },
  };
});

describe('useAppUpdate', () => {
  beforeEach(() => void (pwa.updateController = null));

  it('reports no update when service workers are unavailable', () => {
    const { result } = renderHook(() => useAppUpdate());
    act(() => {
      result.current.apply();
      result.current.dismiss();
    });
    expect(result.current).toMatchObject({
      status: 'idle',
      dismissed: false,
      offlineReady: false,
    });
  });

  it('follows the update controller and passes actions on', async () => {
    const { createUpdateController } = await import(
      '@/lib/pwa/updateController'
    );
    const reload = vi.fn();
    pwa.updateController = createUpdateController({
      serviceWorker: new EventTarget() as ServiceWorkerContainer,
      reload,
      canAutoApply: async () => false,
    });
    const { result } = renderHook(() => useAppUpdate());
    act(() => result.current.dismiss());
    expect(result.current.dismissed).toBe(true);
    act(() => result.current.apply());
    expect(result.current.status).toBe('applying');
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('useAppInstall', () => {
  it('offers installation once the browser allows it', async () => {
    const { result } = renderHook(() => useAppInstall());
    expect(result.current.canInstall).toBe(false);
    const prompt = vi.fn().mockResolvedValue(undefined);
    act(() => {
      window.dispatchEvent(
        Object.assign(new Event('beforeinstallprompt'), {
          prompt,
          userChoice: Promise.resolve({ outcome: 'accepted' }),
        })
      );
    });
    expect(result.current.canInstall).toBe(true);
    await act(() => result.current.install());
    expect(prompt).toHaveBeenCalledOnce();
    expect(result.current).toMatchObject({ canInstall: false, dismissed: false });
  });

  it('remembers that the offer was dismissed', () => {
    const { result } = renderHook(() => useAppInstall());
    act(() => result.current.dismiss());
    expect(result.current.dismissed).toBe(true);
    expect(
      Number(localStorage.getItem(STORAGE_KEYS.common.pwaInstallDismissed))
    ).toBeGreaterThan(Date.now());
  });
});

describe('useOnline', () => {
  it('follows the connection until unmount', () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    const { result, unmount } = renderHook(() => useOnline());
    const change = (value: boolean) => {
      online.mockReturnValue(value);
      act(() => void window.dispatchEvent(new Event(value ? 'online' : 'offline')));
    };
    expect(result.current).toBe(true);
    change(false);
    expect(result.current).toBe(false);
    change(true);
    expect(result.current).toBe(true);
    unmount();
    change(false);
    expect(result.current).toBe(true);
  });
});
