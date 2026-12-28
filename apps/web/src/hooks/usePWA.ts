import { useSyncExternalStore } from 'react';
import { installController, updateController } from '@/lib/pwa';
import type { UpdateState } from '@/lib/pwa/updateController';

const NO_UPDATE: UpdateState = {
  status: 'idle',
  dismissed: false,
  offlineReady: false,
};
const noSubscription = () => () => {};

function subscribeOnline(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

export function useAppUpdate() {
  const state = useSyncExternalStore(
    updateController?.subscribe ?? noSubscription,
    updateController?.getState ?? (() => NO_UPDATE)
  );
  return {
    ...state,
    apply: () => updateController?.apply(),
    dismiss: () => updateController?.dismiss(),
  };
}

export function useAppInstall() {
  const state = useSyncExternalStore(
    installController.subscribe,
    installController.getState
  );
  return {
    ...state,
    install: installController.install,
    dismiss: installController.dismiss,
  };
}

export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine);
}
