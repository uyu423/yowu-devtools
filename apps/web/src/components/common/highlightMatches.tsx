import type { ReactNode } from 'react';
import type { TextSearch } from '@/hooks/useTextSearch';
import { findLast } from '@/lib/jsonLines';

/** Part of a text in which the matches of a search are marked */
export function highlightMatches(
  text: string,
  from: number,
  to: number,
  search?: TextSearch
): ReactNode {
  if (!search || search.matches.length === 0) return text.slice(from, to);
  const { matches, length, current } = search;
  const parts: ReactNode[] = [];
  let shown = from;
  for (let index = findLast(matches, from); matches[index] < to; index++) {
    // A match can begin or end in another row
    const start = Math.max(matches[index], from);
    const end = Math.min(matches[index] + length, to);
    if (end <= start) continue;
    const isCurrent = matches[index] === current?.start;
    parts.push(
      text.slice(shown, start),
      <mark
        key={start}
        data-current={isCurrent || undefined}
        className={
          isCurrent
            ? 'bg-orange-400 text-gray-900'
            : 'bg-yellow-200 dark:bg-yellow-800 text-gray-900 dark:text-yellow-100'
        }
      >
        {text.slice(start, end)}
      </mark>
    );
    shown = end;
  }
  parts.push(text.slice(shown, to));
  return parts;
}
