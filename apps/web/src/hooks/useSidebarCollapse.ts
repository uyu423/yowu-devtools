import { useCallback, useSyncExternalStore } from 'react';
import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';

const STORAGE_KEY = STORAGE_KEYS.common.sidebarCollapsed;

// External store for sidebar collapse state
let sidebarCollapsed = safeLocalStorage.read(STORAGE_KEY) === 'true';
const listeners = new Set<() => void>();

function getSnapshot(): boolean {
  return sidebarCollapsed;
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setSidebarCollapsed(value: boolean): void {
  sidebarCollapsed = value;
  safeLocalStorage.write(STORAGE_KEY, String(value));
  listeners.forEach((listener) => listener());
}

export function useSidebarCollapse() {
  const isCollapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleCollapse = useCallback(() => {
    setSidebarCollapsed(!sidebarCollapsed);
  }, []);

  const setCollapsed = useCallback((value: boolean) => {
    setSidebarCollapsed(value);
  }, []);

  return {
    isCollapsed,
    toggleCollapse,
    setCollapsed,
  };
}
