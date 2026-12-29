import { expect, it, vi } from 'vitest';
import { getScrollBehavior } from './motion';

it.each([
  [true, 'auto'],
  [false, 'smooth'],
])('scrolls for reduced motion = %s with "%s"', (reduced, behavior) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
  }));
  expect(getScrollBehavior()).toBe(behavior);
});
