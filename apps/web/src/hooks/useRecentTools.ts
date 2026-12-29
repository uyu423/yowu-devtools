import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';

const STORAGE_KEY = STORAGE_KEYS.common.recentTools;
const MAX_RECENT_TOOLS = 3;
const SYNC_EVENT_NAME = 'recent-tools-changed';

export interface RecentTool {
  toolId: string;
  timestamp: number;
}

/** The saved value may be damaged or written by another version */
const toRecentTools = (saved: unknown): RecentTool[] =>
  Array.isArray(saved)
    ? saved.filter((tool) => typeof tool?.toolId === 'string')
    : [];

/**
 * Hook for managing recently used tools.
 * Recent tools are persisted in localStorage and synchronized across tabs and components.
 */
export function useRecentTools() {
  const [saved, setRecentTools] = useLocalStorage<RecentTool[]>(
    STORAGE_KEY,
    [],
    { syncEventName: SYNC_EVENT_NAME, isValid: Array.isArray, isSilent: true }
  );
  const recentTools = useMemo(() => toRecentTools(saved), [saved]);

  const addRecentTool = useCallback(
    (toolId: string) => {
      setRecentTools((current) => {
        // Remove existing entry with the same toolId
        const filtered = toRecentTools(current).filter(
          (tool) => tool.toolId !== toolId
        );

        // Add new entry at the beginning
        const updated: RecentTool[] = [
          { toolId, timestamp: Date.now() },
          ...filtered,
        ].slice(0, MAX_RECENT_TOOLS); // Limit to max count

        return updated;
      });
    },
    [setRecentTools]
  );

  const clearRecentTools = useCallback(() => {
    setRecentTools([]);
  }, [setRecentTools]);

  return {
    recentTools,
    addRecentTool,
    clearRecentTools,
  } as const;
}
