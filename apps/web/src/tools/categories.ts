// Groups of the home page, the sidebar and the command palette. The build reads
// this file for the HTML of the home page: no imports of icons or tools here.

/**
 * Tool IDs by category, in the order in which they are shown. Every tool is in
 * exactly one category (tested). Names: `toolCategory` in the locale files.
 */
export const TOOL_CATEGORIES = {
  convert: ['json', 'yaml', 'properties-yaml', 'sql', 'url', 'base64', 'time'],
  text: ['diff', 'regex', 'string-length', 'cron'],
  security: ['jwt-decoder', 'jwt-encoder', 'hash', 'uuid', 'password'],
  api: ['api-tester', 'api-diff', 'api-burst-test', 'curl-parser', 'url-parser'],
  media: ['image-studio', 'video-studio'],
} as const;

export type ToolCategory = keyof typeof TOOL_CATEGORIES;

export interface ToolGroup<T> {
  category: ToolCategory;
  tools: T[];
}

/** Divides tools into their categories and leaves out empty ones */
export const groupTools = <T extends { id: string }>(
  tools: readonly T[]
): ToolGroup<T>[] =>
  Object.entries(TOOL_CATEGORIES)
    .map(([category, ids]) => ({
      category: category as ToolCategory,
      tools: ids.flatMap((id) => tools.find((tool) => tool.id === id) ?? []),
    }))
    .filter((group) => group.tools.length > 0);
