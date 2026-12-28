/**
 * Writes to localStorage without throwing. Browsers refuse writes when the
 * storage is full or blocked; callers keep the value in memory then.
 */
export function storeItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    console.error(`Failed to save to localStorage key "${key}":`, error);
  }
}
