import { getConfig } from '@testing-library/react';
import { vi } from 'vitest';

/**
 * Presses a key right after React has changed the page so that `isShown`
 * returns something, before any other code can run. A listener that is replaced
 * in a normal effect is still the old one at that moment.
 */
export const pressOnceShown = (
  isShown: () => unknown,
  key: KeyboardEventInit
): Promise<void> =>
  // Without act(), so that React updates the page as it does in the browser
  getConfig().asyncWrapper(async () => {
    if (isShown()) throw new Error('Already shown before the key press');
    // React runs effects together with a render that took less than 5 ms. Its
    // clock is made fast here, so that every computer behaves like a slow one.
    // (Not too fast: work that waited for 5 seconds is no longer put off.)
    let time = performance.now();
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => ++time);
    try {
      await new Promise<void>((resolve) => {
        new MutationObserver((_changes, observer) => {
          if (!isShown()) return;
          observer.disconnect();
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...key })
          );
          resolve();
        }).observe(document.body, {
          childList: true,
          characterData: true,
          subtree: true,
        });
      });
    } finally {
      clock.mockRestore();
    }
  });
