import { useEffectEvent, useLayoutEffect } from 'react';

/**
 * Handles every key press on the page while the component is mounted.
 *
 * The handler always sees the state that is on the screen. With a listener that
 * a normal effect replaces, a key pressed right after an update (the image is
 * shown, the button is enabled again) would still reach the previous handler.
 */
export function useGlobalKeyDown(handler: (event: KeyboardEvent) => void) {
  const onKeyDown = useEffectEvent(handler);

  useLayoutEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
