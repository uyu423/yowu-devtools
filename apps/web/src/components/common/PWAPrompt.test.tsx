import { act, screen } from '@testing-library/react';
import { toast, Toaster } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useI18n } from '@/hooks/useI18nHooks';
import { createInstallController } from '@/lib/pwa/installController';
import {
  createUpdateController,
  type UpdateController,
} from '@/lib/pwa/updateController';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { offerInstall as offerInstallTo } from '@/test/offerInstall';
import { renderApp } from '@/test/renderApp';
import { InstallPrompt } from './InstallPrompt';
import { PWAPrompt } from './PWAPrompt';

type InstallController = ReturnType<typeof createInstallController>;

// Real controllers, driven by fake browser events
const pwa = vi.hoisted(() => ({
  install: null as unknown,
  update: null as unknown,
}));
vi.mock('@/lib/pwa', () => ({
  get installController() {
    return pwa.install as InstallController;
  },
  get updateController() {
    return pwa.update as UpdateController | null;
  },
}));

const reload = vi.fn();
let installTarget: EventTarget;

function seedRecentTools(...ids: string[]) {
  localStorage.setItem(
    STORAGE_KEYS.common.recentTools,
    JSON.stringify(ids.map((toolId) => ({ toolId, timestamp: 1 })))
  );
}

const offerInstall = (outcome?: 'accepted' | 'dismissed') =>
  offerInstallTo(outcome, installTarget);

/** Starts the update controller against a service worker in the given state. */
async function startServiceWorker({ controlled = true, waiting = true } = {}) {
  const waitingWorker = { postMessage: vi.fn() };
  const installing = Object.assign(new EventTarget(), { state: 'installing' });
  const registration = Object.assign(new EventTarget(), {
    waiting: waiting ? waitingWorker : null,
    installing: waiting ? null : installing,
    update: async () => {},
  });
  const serviceWorker = Object.assign(new EventTarget(), {
    controller: controlled ? {} : null,
    register: async () => registration,
  });
  const controller = createUpdateController({
    serviceWorker: serviceWorker as unknown as ServiceWorkerContainer,
    reload,
    canAutoApply: async () => false,
  });
  pwa.update = controller;
  await act(() => controller.start('/sw.js'));
  return {
    waitingWorker,
    finishInstalling: () =>
      act(() => {
        installing.state = 'installed';
        installing.dispatchEvent(new Event('statechange'));
      }),
    anotherTabUpdated: () =>
      act(() => {
        serviceWorker.dispatchEvent(new Event('controllerchange'));
      }),
  };
}

const updatePrompt = () =>
  screen.queryByRole('status', { name: 'New version available' });
const installPrompt = () => screen.queryByRole('region', { name: 'Install App' });

/** Both prompts, as on the home page */
const Prompts = () => (
  <>
    <InstallPrompt />
    <PWAPrompt />
  </>
);

beforeEach(() => {
  reload.mockReset();
  installTarget = new EventTarget();
  pwa.install = createInstallController(installTarget as Window);
  pwa.update = null;
});

describe('install prompt', () => {
  it('stays hidden until the browser offers installation', () => {
    seedRecentTools('json', 'url');
    renderApp(<Prompts />);
    expect(installPrompt()).toBeNull();

    offerInstall();
    expect(installPrompt()).not.toBeNull();
  });

  it('stays hidden for a visitor who used only one tool', () => {
    seedRecentTools('json');
    renderApp(<Prompts />);
    offerInstall();
    expect(installPrompt()).toBeNull();
  });

  it('opens the browser dialog and disappears when Install is clicked', async () => {
    seedRecentTools('json', 'url');
    const { user } = renderApp(<Prompts />);
    const prompt = offerInstall();

    await user.click(screen.getByRole('button', { name: 'Install' }));

    expect(prompt).toHaveBeenCalledOnce();
    expect(installPrompt()).toBeNull();
  });

  it('is not offered again after "Not now"', async () => {
    seedRecentTools('json', 'url');
    const { user } = renderApp(<Prompts />);
    const prompt = offerInstall();

    await user.click(screen.getByRole('button', { name: 'Not now' }));
    expect(installPrompt()).toBeNull();
    expect(prompt).not.toHaveBeenCalled();

    offerInstall();
    expect(installPrompt()).toBeNull();
    const until = Number(
      localStorage.getItem(STORAGE_KEYS.common.pwaInstallDismissed)
    );
    expect(until).toBeGreaterThan(Date.now());
  });

  it('is not offered again after the browser dialog was refused', async () => {
    seedRecentTools('json', 'url');
    const { user } = renderApp(<Prompts />);
    offerInstall('dismissed');
    await user.click(screen.getByRole('button', { name: 'Install' }));

    offerInstall();
    expect(installPrompt()).toBeNull();
  });
});

describe('update prompt', () => {
  it('comes before the install prompt, which appears once it is dismissed', async () => {
    seedRecentTools('json', 'url');
    await startServiceWorker();
    const { user } = renderApp(<Prompts />);
    offerInstall();

    expect(installPrompt()).toBeNull();
    expect(updatePrompt()).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Later' }));

    expect(updatePrompt()).toBeNull();
    expect(installPrompt()).not.toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });

  it('blocks both buttons while the update is being applied', async () => {
    const { waitingWorker } = await startServiceWorker();
    const { user } = renderApp(<Prompts />);

    await user.click(screen.getByRole('button', { name: 'Update now' }));

    expect(waitingWorker.postMessage).toHaveBeenCalledWith({
      type: 'SKIP_WAITING',
    });
    const busy = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Updating...',
    });
    const later = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Later',
    });
    expect(busy.disabled).toBe(true);
    expect(later.disabled).toBe(true);
    await user.click(later);
    expect(updatePrompt()).not.toBeNull();
  });

  it('appears when a new version finishes downloading during the visit', async () => {
    const worker = await startServiceWorker({ waiting: false });
    renderApp(<Prompts />);
    expect(updatePrompt()).toBeNull();

    worker.finishInstalling();
    expect(updatePrompt()).not.toBeNull();
  });

  it('asks before reloading a tab that another tab made outdated', async () => {
    const worker = await startServiceWorker({ waiting: false });
    const { user } = renderApp(<Prompts />);

    worker.anotherTabUpdated();
    expect(updatePrompt()).not.toBeNull();
    expect(reload).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Update now' }));
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('connection messages', () => {
  it('announces that the app works offline after the first install', async () => {
    const worker = await startServiceWorker({
      controlled: false,
      waiting: false,
    });
    renderApp(
      <>
        <Toaster />
        <PWAPrompt />
      </>
    );
    worker.finishInstalling();

    expect(
      await screen.findByText('App is ready to work offline')
    ).toBeTruthy();
    expect(updatePrompt()).toBeNull();
  });

  it('tells the user when the connection is lost', async () => {
    const online = vi
      .spyOn(Navigator.prototype, 'onLine', 'get')
      .mockReturnValue(true);
    renderApp(
      <>
        <Toaster />
        <PWAPrompt />
      </>
    );
    expect(screen.queryByText('You are currently offline')).toBeNull();

    online.mockReturnValue(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(await screen.findByText('You are currently offline')).toBeTruthy();
  });

  it('does not repeat its messages after a change of the language', async () => {
    vi.spyOn(Navigator.prototype, 'onLine', 'get').mockReturnValue(false);
    const success = vi.spyOn(toast, 'success');
    const info = vi.spyOn(toast, 'info');
    const worker = await startServiceWorker({
      controlled: false,
      waiting: false,
    });
    function Language() {
      const { locale, setLocale } = useI18n();
      return <button onClick={() => setLocale('ko-KR')}>{locale}</button>;
    }
    const { user } = renderApp(
      <>
        <Language />
        <PWAPrompt />
      </>
    );
    worker.finishInstalling();
    expect(info).toHaveBeenCalledOnce();
    expect(success).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'en-US' }));
    expect(screen.getByRole('button', { name: 'ko-KR' })).toBeTruthy();
    expect(info).toHaveBeenCalledOnce();
    expect(success).toHaveBeenCalledOnce();
  });
});
