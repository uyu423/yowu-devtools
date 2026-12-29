import { afterEach, expect, it, vi } from 'vitest';
import { getRunShortcut, isMac } from './platform';

afterEach(() => vi.restoreAllMocks());

it.each([
  ['MacIntel', true, '⌘↵'],
  ['iPad', true, '⌘↵'],
  ['Win32', false, 'Ctrl+Enter'],
  ['Linux x86_64', false, 'Ctrl+Enter'],
])('knows the keys of %s', (platform, expected, shortcut) => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
  expect(isMac()).toBe(expected);
  expect(getRunShortcut()).toBe(shortcut);
});
