import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { ThemeContext } from './themeContext';
import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = Exclude<Theme, 'system'>;

export interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (nextTheme: Theme) => void;
}

const THEME_KEY = STORAGE_KEYS.common.theme;
const THEME_CLASSES: ResolvedTheme[] = ['light', 'dark'];
const DARK_QUERY = '(prefers-color-scheme: dark)';

// The choice of the user, also when it is made in another tab or deleted
const subscribeToChoice = (onChange: () => void) =>
  safeLocalStorage.subscribe(THEME_KEY, onChange);
const getChoice = (): Theme => {
  const saved = safeLocalStorage.read(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
};
const setTheme = (nextTheme: Theme) => {
  safeLocalStorage.write(THEME_KEY, nextTheme);
};

const subscribeToSystem = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(DARK_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
};
const isSystemDark = () => window.matchMedia(DARK_QUERY).matches;

function useProvideTheme(): ThemeContextValue {
  const theme = useSyncExternalStore(subscribeToChoice, getChoice);
  const systemTheme = useSyncExternalStore(subscribeToSystem, isSystemDark)
    ? 'dark'
    : 'light';
  const resolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const { classList } = document.documentElement;
    classList.remove(...THEME_CLASSES);
    classList.add(resolvedTheme);
  }, [resolvedTheme]);

  return useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme]
  );
}

// Internal ThemeProvider - exported for use in ThemeProvider component file
export function ThemeProviderInternal({ children }: { children: React.ReactNode }) {
  const value = useProvideTheme();
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
