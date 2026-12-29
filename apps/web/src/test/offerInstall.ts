import { act } from '@testing-library/react';
import { vi } from 'vitest';

/** The browser says that the app can be installed. Returns its dialog. */
export function offerInstall(
  outcome: 'accepted' | 'dismissed' = 'accepted',
  target: EventTarget = window
) {
  const prompt = vi.fn(async () => {});
  act(() => {
    target.dispatchEvent(
      Object.assign(new Event('beforeinstallprompt'), {
        prompt,
        userChoice: Promise.resolve({ outcome }),
      })
    );
  });
  return prompt;
}

/** Withdraws the offer: the controller of the app is shared by all tests */
export const endInstallOffer = () =>
  act(() => void window.dispatchEvent(new Event('appinstalled')));
