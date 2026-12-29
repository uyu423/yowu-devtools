import { useMemo } from 'react';
import { getToolById } from '@/tools';
import type { ToolDefinition } from '@/tools/types';
import { useFavorites } from './useFavorites';
import { useRecentTools } from './useRecentTools';

/** Stored lists may name tools that no longer exist */
const toTools = (ids: string[]) => ids.flatMap((id) => getToolById(id) ?? []);

export interface PersonalTools {
  labelKey: 'sidebar.favorites' | 'sidebar.recentTools';
  tools: ToolDefinition[];
}

/**
 * Favorites, and the recent tools that are not among them, without empty lists.
 * @param openToolId - left out of the recent tools: it is already open
 */
export function usePersonalTools(openToolId?: string): PersonalTools[] {
  const { favorites } = useFavorites();
  const { recentTools } = useRecentTools();
  return useMemo(() => {
    const recent = recentTools
      .map(({ toolId }) => toolId)
      .filter((id) => id !== openToolId && !favorites.includes(id));
    const lists: PersonalTools[] = [
      { labelKey: 'sidebar.favorites', tools: toTools(favorites) },
      { labelKey: 'sidebar.recentTools', tools: toTools(recent) },
    ];
    return lists.filter(({ tools }) => tools.length > 0);
  }, [favorites, recentTools, openToolId]);
}
