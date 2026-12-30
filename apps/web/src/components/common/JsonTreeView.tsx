/**
 * JsonTreeView - Reusable JSON tree viewer with collapsible nodes
 * Shared between JSON Viewer tool and API Tester response viewer
 *
 * Works on the lines of the formatted text and renders only the visible ones, so documents
 * with millions of values stay usable.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { useRowScroller } from '@/hooks/useRowScroller';
import type { TextSearch } from '@/hooks/useTextSearch';
import {
  buildRows,
  findLast,
  getDepth,
  getRowEnd,
  getRowLength,
  indexJsonLines,
  translateLines,
  type JsonLines,
} from '@/lib/jsonLines';
import type { RowSource } from '@/lib/rowScroller';
import { cn } from '@/lib/utils';
import { copySelectedRows } from './copySelectedRows';
import { TreeRow } from './JsonTreeRow';

interface JsonTreeViewProps {
  /** Output of JSON.stringify with an indent; numbers can have any number of digits */
  text: string;
  /** From indexJsonLines, if a worker has already prepared it */
  lines?: JsonLines;
  /** Levels that are open at first; a changed level replaces what the user has toggled */
  expandLevel: number | typeof Infinity;
  search?: TextSearch;
  /** 1 for each line to point out, such as the differences to another document */
  marks?: Uint8Array;
  /** Must limit the height: the tree scrolls by itself */
  className?: string;
}

export const JsonTreeView: React.FC<JsonTreeViewProps> = React.memo(
  ({ text, lines: preparedLines, expandLevel, search, marks, className }) => {
    const { t, locale } = useOptionalI18n();
    const lines = useMemo(() => preparedLines ?? indexJsonLines(text), [preparedLines, text]);
    const match = search?.current ?? null;

    /** toggled: lines of brackets that are open or closed against the level */
    const [tree, setTree] = useState({
      text,
      lines,
      expandLevel,
      request: 0,
      toggled: new Set<number>(),
    });
    const request = match?.request ?? tree.request;
    if (
      tree.text !== text ||
      tree.lines !== lines ||
      tree.expandLevel !== expandLevel ||
      tree.request !== request
    ) {
      let { toggled } = tree;
      if (tree.expandLevel !== expandLevel) toggled = new Set();
      else if (tree.text !== text) toggled = translateLines(toggled, tree, { text, lines });
      if (match && tree.request !== request) {
        toggled = openParents(lines, findLast(lines.starts, match.start), expandLevel, toggled);
      }
      setTree({ text, lines, expandLevel, request, toggled });
    }
    const { toggled } = tree;

    const createSource = useCallback(
      (columns: number): RowSource => {
        const rows = buildRows(text, lines.starts, getRowLength(columns, lines.maxLength), {
          ends: lines.ends,
          isOpen: (line, depth) => depth < expandLevel !== toggled.has(line),
        });
        return {
          document: lines,
          rows,
          getLength: (row) => getRowEnd(text, lines.starts, rows, row) - rows.starts[row] + 2,
        };
      },
      [text, lines, expandLevel, toggled]
    );
    const { view, containerRef, rowsRef, onScroll, focusRow } = useRowScroller(
      createSource,
      match
    );
    /** Offset of the row that has the focus: it stays rendered, or the focus would be lost */
    const [focused, setFocused] = useState<number | null>(null);

    const rows = view.source?.rows;
    const isOpen = (line: number) =>
      getDepth(lines, line) < expandLevel !== toggled.has(line);
    const toggle = (line: number) =>
      setTree((previous) => {
        const next = new Set(previous.toggled);
        if (!next.delete(line)) next.add(line);
        return { ...previous, toggled: next };
      });

    const focusLine = (line: number) => {
      const row = findLast(rows!.starts, lines.starts[line]);
      focusRow(row, `button[data-line="${line}"]`);
    };
    const findBracket = (row: number, step: 1 | -1) => {
      for (let next = row; next >= 0 && next < rows!.count; next += step) {
        if (lines.ends[rows!.lines[next]] > 0) return rows!.lines[next];
      }
      return undefined;
    };
    /** Arrow keys as in other trees. Tab only reaches the brackets that are rendered. */
    const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('button[data-line]');
      if (!button || !rows || event.altKey || event.ctrlKey || event.metaKey) return;
      const line = Number(button.dataset.line);
      const row = findLast(rows.starts, lines.starts[line]);
      let target: number | undefined;
      switch (event.key) {
        case 'ArrowDown':
          target = findBracket(row + 1, 1);
          break;
        case 'ArrowUp':
          target = findBracket(row - 1, -1);
          break;
        case 'Home':
          target = findBracket(0, 1);
          break;
        case 'End':
          target = findBracket(rows.count - 1, -1);
          break;
        case 'ArrowRight':
          if (isOpen(line)) target = findBracket(row + 1, 1);
          else toggle(line);
          break;
        case 'ArrowLeft':
          if (isOpen(line)) toggle(line);
          else if (lines.parents[line] > 0) target = lines.parents[line] - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      if (target !== undefined) focusLine(target);
    };

    const renderRow = (row: number, isPinned = false) => {
      const line = rows!.lines[row];
      const start = rows!.starts[row];
      return (
        <TreeRow
          key={start}
          text={text}
          lines={lines}
          line={line}
          start={start}
          end={getRowEnd(text, lines.starts, rows!, row)}
          row={row}
          rowCount={rows!.count}
          isPinned={isPinned}
          isOpen={lines.ends[line] > 0 && isOpen(line)}
          isMarked={marks?.[line] === 1}
          search={search}
          t={t}
          locale={locale}
          onToggle={toggle}
        />
      );
    };

    // Rows of an older text are replaced before the browser paints
    const isCurrent = rows !== undefined && view.source?.document === lines;
    const pinned = focused !== null && isCurrent ? findLast(rows.starts, focused) : -1;
    const isPinned =
      pinned >= 0 &&
      rows!.starts[pinned] === focused &&
      (pinned < view.first || pinned >= view.last);
    const items: React.ReactNode[] = [];
    if (isCurrent) {
      // In document order, or React would move the focused element, which ends the focus
      if (isPinned && pinned < view.first) items.push(renderRow(pinned, true));
      for (let row = view.first; row < view.last; row++) items.push(renderRow(row));
      if (isPinned && pinned >= view.last) items.push(renderRow(pinned, true));
    }

    return (
      <div
        ref={containerRef}
        onScroll={onScroll}
        onKeyDown={handleKeyDown}
        onFocus={(event) => {
          const row = event.target.closest<HTMLElement>('[data-start]');
          setFocused(row ? Number(row.dataset.start) : null);
        }}
        onBlur={() => setFocused(null)}
        onCopy={copySelectedRows}
        translate="no"
        className={cn(
          'json-tree-view overflow-auto [overflow-anchor:none] font-mono text-sm',
          className
        )}
      >
        <div className="relative" style={{ height: view.height }}>
          <div
            ref={rowsRef}
            role="list"
            className="absolute inset-x-0"
            style={{ top: view.offset }}
          >
            {items}
          </div>
        </div>
      </div>
    );
  }
);
JsonTreeView.displayName = 'JsonTreeView';

/** Opens the brackets around a line */
function openParents(
  lines: JsonLines,
  line: number,
  expandLevel: number,
  toggled: Set<number>
): Set<number> {
  const next = new Set(toggled);
  for (let parent = lines.parents[line]; parent > 0; parent = lines.parents[parent - 1]) {
    const isOpenByLevel = getDepth(lines, parent - 1) < expandLevel;
    if (isOpenByLevel) next.delete(parent - 1);
    else next.add(parent - 1);
  }
  return next;
}
