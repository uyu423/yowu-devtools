/**
 * Service worker update lifecycle.
 *
 * The service worker is the only source of truth for "is there an update":
 * - A new worker that finished installing while the page is controlled is an
 *   update that can really be applied, so the prompt appears only then.
 * - An update that is already waiting when the app starts is applied right away,
 *   as long as this is the only open tab.
 * - "Later" hides the prompt for this session. The next start applies it.
 */

export type UpdateStatus =
  | 'idle'
  /** A new version is downloaded and waiting */
  | 'ready'
  /** Another tab activated the new version; this tab still runs the old code */
  | 'reload'
  | 'applying';

export interface UpdateState {
  status: UpdateStatus;
  dismissed: boolean;
  /** True once, when the app was cached for the first time */
  offlineReady: boolean;
}

export interface UpdateControllerDeps {
  serviceWorker: ServiceWorkerContainer;
  reload: () => void;
  /** Whether switching versions during startup is safe right now */
  canAutoApply: () => Promise<boolean>;
  now?: () => number;
}

const CHECK_INTERVAL_MS = 60 * 60 * 1000;
/** Focus events fire often; do not hit the server on each of them */
const MIN_CHECK_GAP_MS = 60 * 1000;
/** Reload anyway if the new worker never takes control */
const APPLY_TIMEOUT_MS = 5000;

export function createUpdateController({
  serviceWorker,
  reload,
  canAutoApply,
  now = Date.now,
}: UpdateControllerDeps) {
  let state: UpdateState = {
    status: 'idle',
    dismissed: false,
    offlineReady: false,
  };
  let registration: ServiceWorkerRegistration | null = null;
  let lastCheck = -Infinity;
  let reloading = false;
  const listeners = new Set<() => void>();

  const setState = (patch: Partial<UpdateState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  const reloadOnce = () => {
    if (reloading) return;
    reloading = true;
    reload();
  };

  const apply = () => {
    if (state.status === 'applying') return;
    const waiting = registration?.waiting;
    setState({ status: 'applying' });
    if (!waiting) {
      reloadOnce();
      return;
    }
    waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(reloadOnce, APPLY_TIMEOUT_MS);
  };

  const trackInstalling = (worker: ServiceWorker | null) => {
    if (!worker) return;
    const onStateChange = () => {
      if (worker.state !== 'installed') return;
      worker.removeEventListener('statechange', onStateChange);
      if (serviceWorker.controller) {
        // A newer version is worth asking about even if the last one was dismissed
        setState({ status: 'ready', dismissed: false });
      } else {
        setState({ offlineReady: true });
      }
    };
    worker.addEventListener('statechange', onStateChange);
  };

  const check = async () => {
    if (!registration || now() - lastCheck < MIN_CHECK_GAP_MS) return;
    lastCheck = now();
    try {
      await registration.update();
    } catch {
      // Offline or server unavailable: the next check retries
    }
  };

  const start = async (scriptUrl: string) => {
    let hadController = Boolean(serviceWorker.controller);
    serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (state.status === 'applying') {
        reloadOnce();
      } else {
        // Reloading here could interrupt work in progress, so ask instead
        setState({ status: 'reload', dismissed: false });
      }
    });

    registration = await serviceWorker.register(scriptUrl, {
      updateViaCache: 'none',
    });
    const updateWasWaiting = Boolean(
      registration.waiting && serviceWorker.controller
    );
    registration.addEventListener('updatefound', () =>
      trackInstalling(registration!.installing)
    );
    trackInstalling(registration.installing);

    if (updateWasWaiting) {
      if (await canAutoApply()) {
        apply();
      } else {
        setState({ status: 'ready' });
      }
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', check);
    setInterval(check, CHECK_INTERVAL_MS);

    // register() does not look for a new version of a known worker; do not
    // depend on when the browser runs its own check
    await check();
  };

  return {
    start,
    check,
    apply,
    dismiss: () => setState({ dismissed: true }),
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type UpdateController = ReturnType<typeof createUpdateController>;
