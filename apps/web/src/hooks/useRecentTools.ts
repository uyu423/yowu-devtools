import { useCallback } from 'react';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import type { StoredFormat } from '@/lib/storedValue';
import { useStoredValue } from './useStoredValue';

const MAX_RECENT_TOOLS = 3;

export interface RecentTool {
  toolId: string;
  timestamp: number;
}

const RECENT_TOOLS: StoredFormat<RecentTool[]> = {
  key: STORAGE_KEYS.common.recentTools,
  empty: [],
  parse: (data) =>
    Array.isArray(data)
      ? data.filter((tool) => typeof tool?.toolId === 'string')
      : null,
  toJson: (tools) => tools,
  // The user opens a tool and does not change this list
  isSilent: true,
};

/** The last opened tools, newest first, the same in every component and tab */
export function useRecentTools() {
  const [recentTools, changeRecentTools] = useStoredValue(RECENT_TOOLS);

  const addRecentTool = useCallback(
    (toolId: string) =>
      changeRecentTools((current) =>
        [
          { toolId, timestamp: Date.now() },
          ...current.filter((tool) => tool.toolId !== toolId),
        ].slice(0, MAX_RECENT_TOOLS)
      ),
    [changeRecentTools]
  );

  const clearRecentTools = useCallback(
    () => changeRecentTools(() => []),
    [changeRecentTools]
  );

  return { recentTools, addRecentTool, clearRecentTools } as const;
}
