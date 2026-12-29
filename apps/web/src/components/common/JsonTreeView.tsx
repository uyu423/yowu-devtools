/**
 * JsonTreeView - Reusable JSON tree viewer with collapsible nodes
 * Shared between JSON Viewer tool and API Tester response viewer
 *
 * Works on the lines of the formatted text and renders only the visible ones, so documents
 * with millions of values stay usable.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { useRowScroller } from '@/hooks/useRowScroller';
import type { TextSearch } from '@/hooks/useTextSearch';
import {
  buildRows,
  findLast,
  getDepth,
  getLineEnd,
  getRowEnd,
  getRowLength,
  getStringEnd,
  indexJsonLines,
  translateLines,
  type JsonLines,
} from '@/lib/jsonLines';
import { formatNumber } from '@/lib/format';
import type { RowSource } from '@/lib/rowScroller';
import { cn } from '@/lib/utils';
import { highlightMatches } from './highlightMatches';
import { copySelectedRows } from './copySelectedRows';

/** Pixels per level */
const INDENT = 16;
const MUTED = 'text-muted';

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

interface TreeRowProps {
  text: string;
  lines: JsonLines;
  line: number;
  /** Part of the text in this row: a line, or a part of a very long one */
  start: number;
  end: number;
  row: number;
  rowCount: number;
  /** Outside the visible part, only kept for the focus */
  isPinned: boolean;
  isOpen: boolean;
  isMarked: boolean;
  search?: TextSearch;
  t: (key: string) => string;
  locale: string;
  onToggle: (line: number) => void;
}

const TreeRow: React.FC<TreeRowProps> = ({
  text,
  lines,
  line,
  start,
  end,
  row,
  rowCount,
  isPinned,
  isOpen,
  isMarked,
  search,
  t,
  locale,
  onToggle,
}) => {
  const depth = getDepth(lines, line);
  const lineStart = lines.starts[line];
  const lineEnd = getLineEnd(text, lines.starts, line);
  let valueStart = lineStart;
  while (text[valueStart] === ' ') valueStart++;
  const valueEnd = text[lineEnd - 1] === ',' ? lineEnd - 1 : lineEnd;

  const show = (from: number, to: number) =>
    highlightMatches(text, Math.max(from, start), Math.min(to, end), search);
  const isShown = (from: number, to: number) => from < end && to > start;

  let key: string | undefined;
  let keyContent: React.ReactNode;
  if (text[valueStart] === '"') {
    const keyEnd = getStringEnd(text, valueStart);
    if (text[keyEnd] === ':') {
      key = text.slice(valueStart + 1, keyEnd - 1);
      keyContent = (
        <>
          {isShown(valueStart, keyEnd) && (
            <span className="text-foreground">{show(valueStart, keyEnd)}</span>
          )}
          {isShown(keyEnd, keyEnd + 1) && (
            <span className={cn(MUTED, 'mx-1')}>{show(keyEnd, keyEnd + 1)}</span>
          )}
        </>
      );
      valueStart = keyEnd + 2;
    }
  }

  const position = {
    role: 'listitem',
    'data-row': isPinned ? undefined : row,
    'data-start': start,
    'data-continued': start > lineStart || undefined,
    'data-marked': isMarked || undefined,
    'aria-posinset': row + 1,
    'aria-setsize': rowCount,
  };
  const className = cn(
    'whitespace-break-spaces break-all [line-break:anywhere]',
    // The colours of the values are too weak on this background
    isMarked && 'bg-match [&_*]:text-foreground!',
    isPinned && 'absolute top-0 h-0 overflow-hidden'
  );
  // Deep levels scroll sideways instead of getting narrower than a few characters
  const style = { paddingLeft: depth * INDENT, minWidth: `calc(${depth * INDENT}px + 10rem)` };
  const isLineEnd = end === lineEnd;
  const closingLine = lines.ends[line];

  if (closingLine > 0) {
    const isArray = text[valueStart] === '[';
    const summary = t(isArray ? 'common.jsonItems' : 'common.jsonKeys').replace(
      '{count}',
      formatNumber(lines.counts[line], locale)
    );
    const hasComma = text[getLineEnd(text, lines.starts, closingLine) - 1] === ',';
    return (
      <div
        {...position}
        className={cn(
          className,
          'cursor-pointer rounded-sm hover:bg-surface-hover'
        )}
        style={style}
        onClick={() => onToggle(line)}
      >
        {start === lineStart && (
          // Needs no click handler: the click reaches the row, which stays clickable as a
          // whole. Only the arrow is a button so that the text can be selected and copied.
          <button
            type="button"
            data-line={line}
            aria-expanded={isOpen}
            aria-label={key === undefined ? summary : `${key} (${summary})`}
            className={cn(
              MUTED,
              'mr-1 w-3 cursor-pointer rounded-sm text-left select-none',
              FOCUS_RING_INSET
            )}
          >
            {isOpen ? '▾' : '▸'}
          </button>
        )}
        {keyContent}
        {isLineEnd && (
          <span className={MUTED}>{show(valueStart, valueEnd)}</span>
        )}
        {isLineEnd && !isOpen && (
          <>
            <span className={cn(MUTED, 'mx-1')}>...</span>
            <span className={MUTED}>{isArray ? ']' : '}'}</span>
            <span className="ml-1 text-xs text-muted">({summary})</span>
            {hasComma && <span className={MUTED}>,</span>}
          </>
        )}
      </div>
    );
  }

  const isClosing = text[valueStart] === '}' || text[valueStart] === ']';
  return (
    <div {...position} className={className} style={style}>
      {keyContent}
      {isShown(valueStart, valueEnd) && (
        <span className={isClosing ? 'ml-4 text-muted' : undefined}>
          <TreeValue
            text={text}
            start={valueStart}
            end={valueEnd}
            isLastPart={end >= valueEnd}
          >
            {show(valueStart, valueEnd)}
          </TreeValue>
        </span>
      )}
      {valueEnd < lineEnd && isLineEnd && <span className={MUTED}>{show(valueEnd, lineEnd)}</span>}
    </div>
  );
};

/** Color or link for a value, chosen by its first character */
const TreeValue: React.FC<{
  text: string;
  start: number;
  end: number;
  isLastPart: boolean;
  children: React.ReactNode;
}> = ({ text, start, end, isLastPart, children }) => {
  switch (text[start]) {
    case '"':
      if (/^https?:\/\//i.test(text.slice(start + 1, start + 9))) {
        return (
          <a
            href={JSON.parse(text.slice(start, end))}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link underline-offset-2 hover:underline"
          >
            {children}
            {isLastPart && <ExternalLink aria-hidden className="ml-1 inline size-3" />}
          </a>
        );
      }
      return <span className="text-code-string">{children}</span>;
    case 't':
    case 'f':
      return <span className="text-code-keyword">{children}</span>;
    case 'n':
    case '{':
    case '[':
    case '}':
    case ']':
      return <span className={MUTED}>{children}</span>;
    default:
      return <span className="text-code-number">{children}</span>;
  }
};
