import type { FoundMatch, TextRange } from './search';

export interface Highlight {
  from: number;
  to: number;
  className: string;
}

// EditorPanel reads the name of the colour from the class
const MATCH_COLOR = 'bg-yellow-200 dark:bg-yellow-900';
const GROUP_COLORS = [
  'bg-blue-200 dark:bg-blue-900',
  'bg-green-200 dark:bg-green-900',
  'bg-yellow-200 dark:bg-yellow-900',
  'bg-purple-200 dark:bg-purple-900',
  'bg-pink-200 dark:bg-pink-900',
  'bg-indigo-200 dark:bg-indigo-900',
  'bg-red-200 dark:bg-red-900',
  'bg-orange-200 dark:bg-orange-900',
];

/** Marks all matches, and the groups of the selected one in their own colours */
export function buildHighlights(
  matches: FoundMatch[],
  selectedIndex: number | undefined
): Highlight[] {
  return matches.flatMap(({ index: start, length, groups }, matchIndex) => {
    const end = start + length;
    // Without the d flag there are only texts, and their positions are unknown
    const ranges =
      matchIndex === selectedIndex
        ? groups.map((group) => (Array.isArray(group) ? group : undefined))
        : [];
    // Groups can nest, or lie outside the match when captured by a lookaround
    const edges = [start, end, ...ranges.flatMap((range) => range ?? [])]
      .filter((edge) => edge >= start && edge <= end)
      .sort((a, b) => a - b);

    // Colour every piece between two edges by its innermost group.
    // Empty pieces are left out because CodeMirror rejects them.
    return edges
      .slice(1)
      .map((to, i): TextRange => [edges[i], to])
      .filter(([from, to]) => from < to)
      .map(([from, to]) => {
        let group = -1;
        ranges.forEach((range, i) => {
          if (range && range[0] <= from && range[1] >= to) group = i;
        });
        return {
          from,
          to,
          className:
            group === -1
              ? MATCH_COLOR
              : `font-semibold ${GROUP_COLORS[group % GROUP_COLORS.length]}`,
        };
      });
  });
}
