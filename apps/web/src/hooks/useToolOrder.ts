import { useCallback, useState } from 'react';
import { safeLocalStorage } from '@/lib/safeStorage';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { tools } from '@/tools';
import type { ToolDefinition } from '@/tools/types';

/** Stored since v1.2, so the names stay. "added" is the order of categories.ts. */
export const TOOL_ORDERS = ['added', 'alphabetical', 'newest'] as const;
export type ToolOrder = (typeof TOOL_ORDERS)[number];

/** Order of the tools inside a group of the sidebar */
export function useToolOrder() {
  const [order, setOrder] = useState<ToolOrder>(() => {
    const saved = safeLocalStorage.read(STORAGE_KEYS.common.toolSort);
    return TOOL_ORDERS.find((name) => name === saved) ?? 'added';
  });

  const changeOrder = useCallback((next: ToolOrder) => {
    setOrder(next);
    safeLocalStorage.write(STORAGE_KEYS.common.toolSort, next);
  }, []);

  return [order, changeOrder] as const;
}

export function sortTools(
  group: readonly ToolDefinition[],
  order: ToolOrder
): readonly ToolDefinition[] {
  if (order === 'alphabetical') {
    return [...group].sort((a, b) => a.title.localeCompare(b.title));
  }
  if (order === 'newest') {
    return [...group].sort((a, b) => tools.indexOf(b) - tools.indexOf(a));
  }
  return group;
}
