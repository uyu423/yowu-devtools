import React, { useCallback, useMemo } from 'react';
import { useRowScroller } from '@/hooks/useRowScroller';
import type { TextSearch } from '@/hooks/useTextSearch';
import { buildRows, getRowEnd, getRowLength } from '@/lib/jsonLines';
import type { RowSource } from '@/lib/rowScroller';
import { cn } from '@/lib/utils';
import { copySelectedRows } from './copySelectedRows';
import { highlightMatches } from './highlightMatches';

interface LargeTextViewProps {
  text: string;
  /** Offsets of the lines. Without them the text is a single line. */
  lines?: { starts: Uint32Array; maxLength: number };
  label: string;
  search?: TextSearch;
  /** Must limit the height: the text scrolls by itself */
  className?: string;
}

/** Read-only text that renders only its visible part, even if it is one very long line */
export const LargeTextView: React.FC<LargeTextViewProps> = React.memo(
  ({ text, lines, label, search, className }) => {
    const { starts, maxLength } = useMemo(
      () => lines ?? { starts: new Uint32Array(1), maxLength: text.length },
      [lines, text]
    );
    const createSource = useCallback(
      (columns: number): RowSource => {
        const rows = buildRows(text, starts, getRowLength(columns, maxLength));
        return {
          document: starts,
          rows,
          getLength: (row) => getRowEnd(text, starts, rows, row) - rows.starts[row],
        };
      },
      [text, starts, maxLength]
    );
    const { view, containerRef, rowsRef, onScroll } = useRowScroller(
      createSource,
      search?.current
    );

    const rows = view.source?.document === starts ? view.source.rows : undefined;
    const items: React.ReactNode[] = [];
    for (let row = view.first; rows && row < view.last; row++) {
      const start = rows.starts[row];
      const end = getRowEnd(text, starts, rows, row);
      items.push(
        <span key={start} data-row={row} data-continued className="block">
          {highlightMatches(text, start, end, search)}
          {text[end] === '\n' && '\n'}
        </span>
      );
    }

    return (
      <div
        ref={containerRef}
        onScroll={onScroll}
        onCopy={copySelectedRows}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={cn(
          'overflow-auto [overflow-anchor:none] font-mono text-sm text-gray-800 dark:text-gray-200',
          'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500',
          className
        )}
      >
        <div className="relative" style={{ height: view.height }}>
          {/* Breaks at any character, so that split lines have no gaps */}
          <pre
            ref={rowsRef}
            className="absolute inset-x-0 m-0 font-mono whitespace-break-spaces break-all [line-break:anywhere]"
            style={{ top: view.offset }}
          >
            {items}
          </pre>
        </div>
      </div>
    );
  }
);
LargeTextView.displayName = 'LargeTextView';
