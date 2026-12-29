import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { blockStorage } from '@/test/brokenStorage';
import { useSidebarCollapse } from '../useSidebarCollapse';

// The module reads the stored choice while it loads
vi.hoisted(() =>
  localStorage.setItem('yowu-devtools:common:sidebar-collapsed', 'true')
);

it('restores, shares and stores the collapsed state', () => {
  const stored = () => localStorage.getItem(STORAGE_KEYS.common.sidebarCollapsed);
  const { result } = renderHook(() => useSidebarCollapse());
  const other = renderHook(() => useSidebarCollapse());
  expect(result.current.isCollapsed).toBe(true);

  act(() => result.current.toggleCollapse());
  expect(result.current.isCollapsed).toBe(false);
  expect(other.result.current.isCollapsed).toBe(false);
  expect(stored()).toBe('false');

  other.unmount();
  act(() => result.current.setCollapsed(true));
  expect(result.current.isCollapsed).toBe(true);
  expect(other.result.current.isCollapsed).toBe(false);
  expect(stored()).toBe('true');
});

it('can be loaded and used while the storage is blocked', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  blockStorage();
  vi.resetModules();
  const loaded = await import('../useSidebarCollapse');
  const { result } = renderHook(() => loaded.useSidebarCollapse());
  expect(result.current.isCollapsed).toBe(false);
  act(() => result.current.toggleCollapse());
  expect(result.current.isCollapsed).toBe(true);
});
