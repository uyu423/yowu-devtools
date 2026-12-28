import { useSyncExternalStore } from 'react';

/** Same width as Tailwind's `lg` breakpoint */
const DESKTOP_QUERY = '(min-width: 1024px)';

const subscribe = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(DESKTOP_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
};
const getSnapshot = () => window.matchMedia(DESKTOP_QUERY).matches;

/** Whether the desktop layout (`lg:` classes) is shown */
export const useIsDesktop = () => useSyncExternalStore(subscribe, getSnapshot);
