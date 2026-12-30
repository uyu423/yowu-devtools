import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { findHiddenLines, groupIntoHunks, type LineDiffEntry } from '../textDiff';

export function HunkPane({
  lineDiff,
  contextLines,
}: {
  lineDiff: LineDiffEntry[];
  contextLines: number;
}) {
  const hunks = useMemo(
    () => groupIntoHunks(lineDiff, contextLines),
    [lineDiff, contextLines]
  );
  const gaps = findHiddenLines(lineDiff, hunks);

  const [expandedGaps, setExpandedGaps] = useState<Set<string>>(new Set());

  const toggleGap = (gapKey: string) => {
    setExpandedGaps((prev) => {
      const next = new Set(prev);
      if (next.has(gapKey)) {
        next.delete(gapKey);
      } else {
        next.add(gapKey);
      }
      return next;
    });
  };

  // Gives all line numbers the same width
  const maxLineNum = lineDiff.reduce(
    (max, line) => Math.max(max, line.leftLineNum ?? 0, line.rightLineNum ?? 0),
    1
  );
  const lineNumWidth = String(maxLineNum).length;

  const renderGap = (index: number, gapKey: string) => {
    const gap = gaps[index];
    if (!gap?.count) return null;
    const isExpanded = expandedGaps.has(gapKey);
    return (
      <CollapsedSection
        hiddenCount={gap.count}
        isExpanded={isExpanded}
        onToggle={() => toggleGap(gapKey)}
        lines={isExpanded ? lineDiff.slice(gap.start, gap.start + gap.count) : []}
        lineNumWidth={lineNumWidth}
      />
    );
  };

  return (
    <div translate="no" className="overflow-x-auto font-mono text-sm">
      {hunks.map((hunk, hunkIdx) => (
        <React.Fragment key={hunkIdx}>
          {renderGap(hunkIdx, `before-${hunkIdx}`)}

          <div className="border-b border-line bg-info-surface px-3 py-1 text-xs text-info-text">
            @@ -{hunk.startLeft},{hunk.countLeft} +{hunk.startRight},
            {hunk.countRight} @@
          </div>

          {hunk.lines.map((line, lineIdx) => (
            <HunkLine key={lineIdx} line={line} lineNumWidth={lineNumWidth} />
          ))}
        </React.Fragment>
      ))}

      {hunks.length > 0 && renderGap(hunks.length, `after-${hunks.length - 1}`)}
    </div>
  );
}

function HunkLine({
  line,
  lineNumWidth,
}: {
  line: LineDiffEntry;
  lineNumWidth: number;
}) {
  const colors = {
    add: 'bg-success-surface text-success-text',
    remove: 'bg-danger-surface text-danger-text',
    same: 'text-foreground',
  }[line.type];

  const prefix = line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' ';
  const numberClass =
    'min-w-10 shrink-0 border-r border-line bg-surface-muted px-2 py-0.5 text-right text-muted tabular-nums select-none';

  return (
    <div className={cn('flex', colors)}>
      <div className={numberClass}>
        {line.leftLineNum?.toString().padStart(lineNumWidth, ' ') || ''}
      </div>
      <div className={numberClass}>
        {line.rightLineNum?.toString().padStart(lineNumWidth, ' ') || ''}
      </div>
      <div className="w-5 shrink-0 py-0.5 text-center font-semibold">
        {prefix}
      </div>
      <div className="min-w-0 flex-1 py-0.5 pr-3 break-all whitespace-pre-wrap">
        {line.content || ' '}
      </div>
    </div>
  );
}

function CollapsedSection({
  hiddenCount,
  isExpanded,
  onToggle,
  lines,
  lineNumWidth,
}: {
  hiddenCount: number;
  isExpanded: boolean;
  onToggle: () => void;
  lines: LineDiffEntry[];
  lineNumWidth: number;
}) {
  const { t, locale } = useI18n();
  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        icon={isExpanded ? ChevronUp : ChevronDown}
        aria-expanded={isExpanded}
        onClick={onToggle}
        className="w-full rounded-none bg-surface-muted font-sans text-xs focus-visible:-outline-offset-2"
      >
        {isExpanded
          ? t('tool.diff.collapseLines')
          : t('tool.diff.expandCollapsed').replace('{n}', formatNumber(hiddenCount, locale))}
      </Button>
      {lines.map((line, idx) => (
        <HunkLine key={idx} line={line} lineNumWidth={lineNumWidth} />
      ))}
    </div>
  );
}
