import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';

/** Not in lib.dom yet */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_MS = 90 * 24 * 60 * 60 * 1000;

function isDismissed(): boolean {
  const until = Number(
    safeLocalStorage.read(STORAGE_KEYS.common.pwaInstallDismissed)
  );
  return until > Date.now();
}

/**
 * Keeps the browser's install prompt for later use.
 * Must be created before React mounts: the event fires only once.
 */
export function createInstallController(target: Window = window) {
  let promptEvent: BeforeInstallPromptEvent | null = null;
  let state = { canInstall: false, dismissed: isDismissed() };
  const listeners = new Set<() => void>();

  const setState = (patch: Partial<typeof state>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  const dismiss = () => {
    safeLocalStorage.write(
      STORAGE_KEYS.common.pwaInstallDismissed,
      String(Date.now() + DISMISS_MS)
    );
    setState({ dismissed: true });
  };

  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    promptEvent = event as BeforeInstallPromptEvent;
    setState({ canInstall: true });
  });
  target.addEventListener('appinstalled', () => {
    promptEvent = null;
    setState({ canInstall: false });
  });

  return {
    install: async () => {
      if (!promptEvent) return;
      const event = promptEvent;
      // The browser allows each event to be used once
      promptEvent = null;
      setState({ canInstall: false });
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === 'dismissed') dismiss();
    },
    dismiss,
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
