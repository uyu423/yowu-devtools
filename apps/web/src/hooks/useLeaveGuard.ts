import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { setPopStateGuard } from '@/lib/popStateGuard';

/** Address of a link, or the Back button */
type Target = { url: string } | 'back';

/** Address of another page of the app, if the click opens one in this tab */
function getInternalLink(event: MouseEvent): string | null {
  const link = (event.target as Element).closest('a');
  if (!link?.href || link.target || link.download) return null;
  const url = new URL(link.href);
  return url.origin === window.location.origin &&
    url.pathname !== window.location.pathname
    ? link.href
    : null;
}

/**
 * Asks before the page is left while work is running: the browser asks when the tab
 * is closed or reloaded, the tool shows a dialog for links and for the Back button.
 */
export function useLeaveGuard(isActive: boolean, stopWork: () => void) {
  const [target, setTarget] = useState<Target | null>(null);

  useEffect(() => {
    if (!isActive) return;
    const { href } = window.location;
    const historyState: unknown = window.history.state;

    const handleClick = (event: MouseEvent) => {
      const url = getInternalLink(event);
      if (!url) return;
      event.preventDefault();
      event.stopPropagation();
      setTarget({ url });
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // For Safari and older versions of Chrome
      event.returnValue = true;
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('beforeunload', handleBeforeUnload);
    setPopStateGuard((event) => {
      // Keep the router from showing the other page, and put this one back
      event.stopImmediatePropagation();
      window.history.pushState(historyState, '', href);
      setTarget('back');
    });
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      setPopStateGuard(null);
    };
  }, [isActive]);

  return {
    /** Show the question */
    isAsking: target !== null,
    stay: () => setTarget(null),
    leave: () => {
      // At once, so that the listeners above do not ask again
      flushSync(() => {
        stopWork();
        setTarget(null);
      });
      if (target === 'back') window.history.back();
      else if (target) window.location.href = target.url;
    },
  };
}
