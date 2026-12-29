import { act } from '@testing-library/react';
import { vi } from 'vitest';
import { buildToolStateKey } from '@/lib/storageKeys';

/** The tab is closed, reloaded or opens another page. What was typed must be stored now. */
export const leavePage = () =>
  act(() => void window.dispatchEvent(new Event('pagehide')));

/** The user looks at another tab */
export function hidePage() {
  const state = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('hidden');
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
  state.mockRestore();
}

/** What a tool finds after a reload at this moment, with the time of the change */
export function readStoredTool(toolId: string) {
  leavePage();
  return JSON.parse(localStorage.getItem(buildToolStateKey(toolId))!);
}
