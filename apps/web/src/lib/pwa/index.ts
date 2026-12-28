import { SESSION_KEYS } from '@/lib/storageKeys';
import { createInstallController } from './installController';
import { createUpdateController } from './updateController';

const TAB_LOCK = 'yowu-devtools:tab';
const AUTO_APPLY_GAP_MS = 60 * 1000;

/** Runtime caches of the service worker shipped up to v1.5.2 */
const LEGACY_CACHES = ['tools-yowu-dev-cache', 'image-cache'];

/**
 * Every tab holds a shared lock, so counting holders counts open tabs.
 *
 * A page in the back/forward cache keeps its locks but is not an open tab, so
 * the lock is given back when the page is left and taken again when it returns.
 */
function holdTabLock() {
  const { locks } = navigator;
  if (!locks) return;

  let controller: AbortController;
  const acquire = () => {
    controller = new AbortController();
    const { signal } = controller;
    // The signal drops a request that is still waiting. Once the lock is held
    // the signal has no effect on it, so the holder has to listen itself.
    const hold = () =>
      signal.aborted
        ? undefined
        : new Promise<void>((resolve) => {
            signal.addEventListener('abort', () => resolve());
          });
    locks.request(TAB_LOCK, { mode: 'shared', signal }, hold).catch(() => {
      // Dropped while waiting, or locks are not allowed here
    });
  };

  acquire();
  window.addEventListener('pagehide', () => controller.abort());
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) acquire();
  });
}

async function isOnlyTab(): Promise<boolean> {
  if (!navigator.locks) return false;
  const { held = [] } = await navigator.locks.query();
  return held.filter((lock) => lock.name === TAB_LOCK).length <= 1;
}

/** Allows one automatic switch per minute, so a failing one cannot loop. */
async function canAutoApply(): Promise<boolean> {
  const last = Number(sessionStorage.getItem(SESSION_KEYS.pwa.autoAppliedAt));
  if (Date.now() - last < AUTO_APPLY_GAP_MS || !(await isOnlyTab())) {
    return false;
  }
  sessionStorage.setItem(SESSION_KEYS.pwa.autoAppliedAt, String(Date.now()));
  return true;
}

export const installController = createInstallController();

export const updateController =
  'serviceWorker' in navigator
    ? createUpdateController({
        serviceWorker: navigator.serviceWorker,
        reload: () => window.location.reload(),
        canAutoApply,
      })
    : null;

export function startPwa() {
  if (!import.meta.env.PROD || !updateController) return;
  holdTabLock();
  updateController.start('/sw.js').catch((error) => {
    console.warn('[PWA] Service worker registration failed:', error);
  });
  LEGACY_CACHES.forEach((name) => void caches.delete(name));
}
