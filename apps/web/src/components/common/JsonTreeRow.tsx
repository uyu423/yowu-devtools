/** One row of JsonTreeView: a line of the formatted text with its colours */

import React from 'react';
import { ExternalLink } from 'lucide-react';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import type { TextSearch } from '@/hooks/useTextSearch';
import { getDepth, getLineEnd, getStringEnd, type JsonLines } from '@/lib/jsonLines';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { highlightMatches } from './highlightMatches';

/** Pixels per level */
const INDENT = 16;
const MUTED = 'text-muted';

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

export const TreeRow: React.FC<TreeRowProps> = ({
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
