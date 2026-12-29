import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { useResolvedTheme, useTheme } from '../useThemeHooks';

const KEY = STORAGE_KEYS.common.theme;
const setup = () =>
  renderHook(() => ({ ...useTheme(), shown: useResolvedTheme() }), {
    wrapper: ThemeProvider,
  }).result;
const themeClasses = () =>
  ['light', 'dark'].filter((name) =>
    document.documentElement.classList.contains(name)
  );

describe('theme choice', () => {
  it('is restored, applied to the document and stored when it changes', () => {
    localStorage.setItem(KEY, 'dark');
    const result = setup();
    expect(result.current).toMatchObject({ theme: 'dark', shown: 'dark' });
    expect(themeClasses()).toEqual(['dark']);
    act(() => result.current.setTheme('light'));
    expect(result.current.shown).toBe('light');
    expect(themeClasses()).toEqual(['light']);
    expect(localStorage.getItem(KEY)).toBe('light');
  });

  it('follows the system when the stored value is unknown', () => {
    localStorage.setItem(KEY, 'sepia');
    expect(setup().current.theme).toBe('system');
    expect(localStorage.getItem(KEY)).toBe('sepia');
  });

  it('is not stored before the user has made one', () => {
    setup();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('follows another tab and the storage manager', () => {
    const result = setup();
    localStorage.setItem(KEY, 'dark');
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY })));
    expect(result.current).toMatchObject({ theme: 'dark', shown: 'dark' });
    expect(themeClasses()).toEqual(['dark']);
    act(() => safeLocalStorage.remove(KEY));
    expect(result.current).toMatchObject({ theme: 'system', shown: 'light' });
    expect(themeClasses()).toEqual(['light']);
  });

  it('needs a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow('within a ThemeProvider');
  });
});
