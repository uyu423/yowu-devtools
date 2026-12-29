/**
 * useCorsAllowlist - Hook for managing CORS bypass allowlist by origin
 * 
 * Stores allowed origins in localStorage to automatically use extension
 * for CORS bypass without showing the modal repeatedly.
 */

import { useCallback } from 'react';
import { useStoredValue } from '@/hooks/useStoredValue';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { storedTextSet } from '@/lib/storedValue';

const ALLOWLIST = storedTextSet(STORAGE_KEYS.apiTester.corsAllowlist);

interface UseCorsAllowlistReturn {
  /** Set of allowed origins */
  allowedOrigins: Set<string>;
  /** Check if origin is allowed */
  isAllowed: (url: string) => boolean;
  /** Add origin to allowlist */
  addOrigin: (url: string) => void;
  /** Remove origin from allowlist */
  removeOrigin: (origin: string) => void;
  /** Clear all allowed origins */
  clearAllowlist: () => void;
  /** Get origin from URL */
  getOrigin: (url: string) => string | null;
}

/**
 * Extract origin from URL string
 */
const extractOrigin = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    return parsed.origin;
  } catch {
    return null;
  }
};

export const useCorsAllowlist = (): UseCorsAllowlistReturn => {
  const [allowedOrigins, changeAllowlist] = useStoredValue(ALLOWLIST);

  /**
   * Get origin from URL
   */
  const getOrigin = useCallback((url: string): string | null => {
    return extractOrigin(url);
  }, []);

  /**
   * Check if origin is allowed for CORS bypass
   */
  const isAllowed = useCallback((url: string): boolean => {
    const origin = extractOrigin(url);
    if (!origin) return false;
    return allowedOrigins.has(origin);
  }, [allowedOrigins]);

  /**
   * Add origin to allowlist
   */
  const addOrigin = useCallback((url: string): void => {
    const origin = extractOrigin(url);
    if (!origin) return;
    
    changeAllowlist((prev) => new Set(prev).add(origin));
  }, [changeAllowlist]);

  /**
   * Remove origin from allowlist
   */
  const removeOrigin = useCallback((origin: string): void => {
    changeAllowlist((prev) => {
      const next = new Set(prev);
      next.delete(origin);
      return next;
    });
  }, [changeAllowlist]);

  /**
   * Clear all allowed origins
   */
  const clearAllowlist = useCallback((): void => {
    changeAllowlist(() => new Set());
  }, [changeAllowlist]);

  return {
    allowedOrigins,
    isAllowed,
    addOrigin,
    removeOrigin,
    clearAllowlist,
    getOrigin,
  };
};

export default useCorsAllowlist;
