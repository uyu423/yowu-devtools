import { act } from '@testing-library/react';
import { vi } from 'vitest';

/**
 * Simulates a screen of the desktop layout or a smaller one. Returns a function
 * that resizes it across the breakpoint.
 */
export function stubScreen(isDesktop: boolean) {
  const listeners = new Set<() => void>();
  let matches = isDesktop;
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query === '(min-width: 1024px)' && matches;
    },
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
  }));
  return (next: boolean) =>
    act(() => {
      matches = next;
      listeners.forEach((listener) => listener());
    });
}
