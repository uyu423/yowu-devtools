import { useEffect, type RefObject } from 'react';

/**
 * Abort the running request when the user leaves the tool or the page.
 * The browser does not stop requests that the extension sends.
 */
export const useAbortOnLeave = (
  controllerRef: RefObject<AbortController | null>
): void => {
  useEffect(() => {
    const abort = () => controllerRef.current?.abort();
    window.addEventListener('pagehide', abort);
    return () => {
      window.removeEventListener('pagehide', abort);
      abort();
    };
  }, [controllerRef]);
};
