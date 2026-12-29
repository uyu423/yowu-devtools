 
import React, { useDeferredValue, useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { FileDownload } from '@/components/common/FileDownload';
import { Panel } from '@/components/common/Panel';
import { getMimeType } from '@/lib/fileUtils';
import { formatNumber } from '@/lib/format';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { useToolSetup } from '@/hooks/useToolSetup';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { describeWorkerError, useWebWorker, shouldUseWorkerForText } from '@/hooks/useWebWorker';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import type { Diff } from 'diff-match-patch';
import {
  computeLineDiff,
  createUnifiedDiff,
  diffCharacters,
  groupIntoHunks,
  normalizeText,
  toOriginalSegments,
  type Hunk,
  type LineDiffEntry,
  type TextSegment,
} from './textDiff';

// Vite only bundles a worker when "new Worker(new URL(...))" is written in one piece
const createDiffWorker = () =>
  new Worker(new URL('../../workers/diff-calculator.worker.ts', import.meta.url), {
    type: 'module',
  });

const FILE_LIMITS = { accept: '.txt,text/plain', maxSize: 50 * 1024 * 1024 };

/** The underline shows the change without colour, also below spaces */
const REMOVED = 'bg-danger-surface text-danger-text decoration-danger-border';
const ADDED =
  'bg-success-surface text-success-text underline decoration-success-border';

interface DiffToolState {
  left: string;
  right: string;
  view: 'split' | 'unified' | 'hunk';
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  contextLines: number;
}

const DEFAULT_STATE: DiffToolState = {
  left: '',
  right: '',
  view: 'hunk',
  ignoreWhitespace: false,
  ignoreCase: false,
  contextLines: 3,
};

const DiffTool: React.FC = () => {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<DiffToolState>('diff', 'diff', DEFAULT_STATE);

  const debouncedLeft = useDebouncedValue(state.left, 250);
  const debouncedRight = useDebouncedValue(state.right, 250);

  // The checkbox answers at once, the comparison of long texts follows
  const ignoreWhitespace = useDeferredValue(state.ignoreWhitespace);
  const ignoreCase = useDeferredValue(state.ignoreCase);
  const ignoreOptions = useMemo(
    () => ({ ignoreWhitespace, ignoreCase }),
    [ignoreWhitespace, ignoreCase]
  );
  const comparedLeft = useMemo(
    () => normalizeText(debouncedLeft, ignoreOptions),
    [debouncedLeft, ignoreOptions]
  );
  const comparedRight = useMemo(
    () => normalizeText(debouncedRight, ignoreOptions),
    [debouncedRight, ignoreOptions]
  );
  const hasDiff = comparedLeft !== comparedRight;

  // Worker 사용 여부 결정 (디바운싱 전 state.left/right를 기준으로 결정하여 붙여넣기 시 즉시 Worker 모드 전환)
  const shouldUseWorker = React.useMemo(() => {
    const leftShouldUse = shouldUseWorkerForText(state.left, 500_000, 10_000);
    const rightShouldUse = shouldUseWorkerForText(state.right, 500_000, 10_000);
    return leftShouldUse || rightShouldUse;
  }, [state.left, state.right]);

  const workerRequest = useMemo(() => {
    if (!shouldUseWorker || !hasDiff) {
      return null;
    }
    return {
      left: comparedLeft,
      right: comparedRight,
      // Already left out of the texts; the worker would drop line breaks too
      ignoreWhitespace: false,
      ignoreCase,
    };
  }, [shouldUseWorker, hasDiff, comparedLeft, comparedRight, ignoreCase]);

  // Worker를 사용한 diff 계산
  const { result: workerResult, isProcessing, error: workerError } = useWebWorker<
    { left: string; right: string; ignoreWhitespace: boolean; ignoreCase: boolean },
    { success: boolean; diffs?: Diff[]; error?: string }
  >({
    workerUrl: createDiffWorker,
    shouldUseWorker: shouldUseWorker && hasDiff,
    request: workerRequest,
    timeout: 10_000, // 10 seconds timeout
  });

  // The worker only serves the character views; lines are compared below
  const usesWorkerResult = shouldUseWorker && hasDiff && state.view !== 'hunk';
  const characterError = usesWorkerResult && !isProcessing ? describeWorkerError(workerError, t) : null;
  const isCalculating =
    usesWorkerResult && !characterError && (isProcessing || !workerResult);

  // 메인 스레드 diff 계산 (작은 데이터용)
  const mainThreadDiffs = useMemo(
    () => (shouldUseWorker ? [] : diffCharacters(comparedLeft, comparedRight)),
    [comparedLeft, comparedRight, shouldUseWorker]
  );

  // 최종 diff 결과 (Worker 또는 메인 스레드)
  const segments = useMemo(() => {
    if (state.view === 'hunk' || isCalculating) return [];
    return toOriginalSegments(
      shouldUseWorker ? workerResult?.diffs ?? [] : mainThreadDiffs,
      debouncedLeft,
      debouncedRight,
      ignoreOptions
    );
  }, [
    state.view,
    isCalculating,
    shouldUseWorker,
    workerResult,
    mainThreadDiffs,
    debouncedLeft,
    debouncedRight,
    ignoreOptions,
  ]);

  const stats = useMemo(() => {
    return segments.reduce(
      (acc, { op, left, right }) => {
        if (op === 1) acc.added += right.length;
        if (op === -1) acc.removed += left.length;
        return acc;
      },
      { added: 0, removed: 0 }
    );
  }, [segments]);

  // 라인 기반 diff 계산 (hunk view용)
  const lineDiff = useMemo(() => {
    if (!hasDiff) return [];
    return computeLineDiff(debouncedLeft, debouncedRight, ignoreOptions);
  }, [hasDiff, debouncedLeft, debouncedRight, ignoreOptions]);

  // 라인 기반 통계 (hunk view용)
  const lineStats = useMemo(() => {
    return lineDiff.reduce(
      (acc, line) => {
        if (line.type === 'add') acc.added++;
        if (line.type === 'remove') acc.removed++;
        return acc;
      },
      { added: 0, removed: 0 }
    );
  }, [lineDiff]);

  const unifiedExport = useMemo(() => {
    if (!hasDiff) return '';
    return createUnifiedDiff(
      debouncedLeft,
      debouncedRight,
      ignoreOptions,
      state.contextLines
    );
  }, [hasDiff, debouncedLeft, debouncedRight, ignoreOptions, state.contextLines]);

  const { locale } = useI18n();
  const [counts, addedText, removedText] =
    state.view === 'hunk'
      ? [lineStats, 'tool.diff.addedLines', 'tool.diff.removedLines']
      : [stats, 'tool.diff.addedChars', 'tool.diff.removedChars'];

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      <ToolHeader
        title={t('tool.diff.title')}
        description={t('tool.diff.description')}
        onReset={() => resetState()}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <EditorPanel
            title={t('tool.diff.original')}
            value={state.left}
            onChange={(left) => updateState({ left })}
            file={{ ...FILE_LIMITS, onLoad: (left) => updateState({ left }) }}
            resizable
            minHeight={150}
            maxHeight={600}
            heightStorageKey="diff:ui:left-height"
          />
          <EditorPanel
            title={t('tool.diff.modified')}
            value={state.right}
            onChange={(right) => updateState({ right })}
            file={{ ...FILE_LIMITS, onLoad: (right) => updateState({ right }) }}
            resizable
            minHeight={150}
            maxHeight={600}
            heightStorageKey="diff:ui:right-height"
          />
        </div>

        <ActionBar>
          <SegmentedControl
            label={t('common.view')}
            size="sm"
            options={[
              { value: 'split' as const, label: t('tool.diff.splitView') },
              { value: 'unified' as const, label: t('tool.diff.unifiedView') },
              { value: 'hunk' as const, label: t('tool.diff.hunkView') },
            ]}
            value={state.view}
            onChange={(view) => updateState({ view })}
          />
          <CheckboxWithLabel
            checked={state.ignoreWhitespace}
            onChange={(checked) => updateState({ ignoreWhitespace: checked })}
            isLoading={ignoreWhitespace !== state.ignoreWhitespace}
            label={t('tool.diff.ignoreWhitespace')}
            help={t('tool.diff.ignoreWhitespaceTooltip')}
          />
          <CheckboxWithLabel
            checked={state.ignoreCase}
            onChange={(checked) => updateState({ ignoreCase: checked })}
            isLoading={ignoreCase !== state.ignoreCase}
            label={t('tool.diff.ignoreCase')}
            help={t('tool.diff.ignoreCaseTooltip')}
          />
          {state.view === 'hunk' && (
            <div className="flex flex-wrap items-center gap-2">
              <OptionLabel tooltip={t('tool.diff.contextLinesTooltip')}>
                {t('tool.diff.contextLines')}
              </OptionLabel>
              <Select
                label={t('tool.diff.contextLines')}
                value={String(state.contextLines)}
                onChange={(val) => updateState({ contextLines: Number(val) })}
                options={[
                  { value: '1', label: '1' },
                  { value: '3', label: '3' },
                  { value: '5', label: '5' },
                  { value: '10', label: '10' },
                ]}
              />
            </div>
          )}
        </ActionBar>

        {/* Scrolls inside, so that a long diff does not move the ad below */}
        <div className="flex h-80 flex-col gap-3 xl:h-[max(20rem,40dvh)]">
          {characterError && (
            <ErrorBanner
              className="shrink-0"
              message={t('tool.diff.comparisonFailed')}
              details={characterError}
            />
          )}
          <Panel
            title={t('tool.diff.diffResult')}
            className="min-h-0 flex-1"
            contentClassName="overflow-y-auto rounded-b-lg"
            summary={
              !characterError && (
                <>
                  <Badge tone="success">
                    {t(addedText).replace('{n}', formatNumber(counts.added, locale))}
                  </Badge>
                  <Badge tone="danger">
                    {t(removedText).replace('{n}', formatNumber(counts.removed, locale))}
                  </Badge>
                </>
              )
            }
            actions={
              <>
                <FileDownload
                  content={unifiedExport}
                  fileName="diff.txt"
                  mimeType={getMimeType('txt')}
                  disabled={!hasDiff}
                  size="sm"
                  className="my-0.5 pointer-coarse:min-h-11"
                >
                  {t('tool.diff.downloadUnified')}
                </FileDownload>
                <CopyButton
                  value={unifiedExport}
                  message={t('tool.diff.copiedUnifiedDiff')}
                  size="sm"
                  className="pointer-coarse:size-11"
                />
              </>
            }
          >
            {isCalculating && (
              <Spinner label={t('tool.diff.calculatingDiff')} className="p-4" />
            )}
            {!hasDiff && (
              <EmptyState>{t('tool.diff.bothIdentical')}</EmptyState>
            )}
            {segments.length > 0 && hasDiff && state.view === 'split' && (
              <div className="grid xl:grid-cols-2 xl:divide-x xl:divide-line">
                <DiffPane label={t('tool.diff.original')} type="left" segments={segments} />
                <DiffPane label={t('tool.diff.modified')} type="right" segments={segments} />
              </div>
            )}
            {segments.length > 0 && hasDiff && state.view === 'unified' && (
              <UnifiedPane segments={segments} />
            )}
            {hasDiff && state.view === 'hunk' && (
              <HunkPane
                lineDiff={lineDiff}
                contextLines={state.contextLines}
                expandText={t('tool.diff.expandCollapsed')}
                collapseText={t('tool.diff.collapseLines')}
              />
            )}
          </Panel>
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

const DiffPane: React.FC<{
  label: string;
  type: 'left' | 'right';
  segments: TextSegment[];
}> = ({ label, type, segments }) => {
  return (
    <div className="min-w-0">
      <h3 className="border-b border-line px-3 py-1.5 text-xs font-semibold text-muted">
        {label}
      </h3>
      <pre
        translate="no"
        className="p-3 font-mono text-sm break-words whitespace-pre-wrap text-foreground"
      >
        {segments.map((segment, idx) => {
          const { op } = segment;
          const text = segment[type];
          if (!text) return null;
          const highlight =
            op === 0 ? '' : op === -1 ? cn(REMOVED, 'underline') : ADDED;
          return (
            <span key={`${type}-${idx}`} className={highlight}>
              {text}
            </span>
          );
        })}
      </pre>
    </div>
  );
};

const UnifiedPane: React.FC<{ segments: TextSegment[] }> = ({ segments }) => (
  <pre
    translate="no"
    className="p-3 font-mono text-sm break-words whitespace-pre-wrap text-foreground"
  >
    {segments.map(({ op, left, right }, idx) => {
      const style =
        op === 0 ? '' : op === 1 ? ADDED : cn(REMOVED, 'line-through');
      const prefix = op === 0 ? '' : op === 1 ? '+ ' : '- ';
      return (
        <span key={idx} className={style}>
          {prefix}
          {right || left}
        </span>
      );
    })}
  </pre>
);

// ===== Hunk View =====

const HunkPane: React.FC<{
  lineDiff: LineDiffEntry[];
  contextLines: number;
  expandText: string;
  collapseText: string;
}> = ({ lineDiff, contextLines, expandText, collapseText }) => {
  const hunks = useMemo(
    () => groupIntoHunks(lineDiff, contextLines),
    [lineDiff, contextLines]
  );

  // 확장 상태 관리
  const [expandedGaps, setExpandedGaps] = React.useState<Set<string>>(
    new Set()
  );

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

  // 전체 라인 수 (라인 번호 너비 계산용)
  const maxLineNum = lineDiff.reduce(
    (max, line) => Math.max(max, line.leftLineNum ?? 0, line.rightLineNum ?? 0),
    1
  );
  const lineNumWidth = String(maxLineNum).length;

  // 각 hunk 사이의 숨겨진 라인 수 계산
  const hiddenLinesBetweenHunks: number[] = [];
  if (hunks.length > 0) {
    // 첫 hunk 전에 숨겨진 라인
    let firstHunkStartIdx = 0;
    for (let i = 0; i < lineDiff.length; i++) {
      if (lineDiff[i] === hunks[0].lines[0]) {
        firstHunkStartIdx = i;
        break;
      }
    }
    hiddenLinesBetweenHunks.push(firstHunkStartIdx);

    // hunk 사이에 숨겨진 라인
    let prevEndIdx = firstHunkStartIdx + hunks[0].lines.length;
    for (let i = 1; i < hunks.length; i++) {
      let currentStartIdx = 0;
      for (let j = prevEndIdx; j < lineDiff.length; j++) {
        if (lineDiff[j] === hunks[i].lines[0]) {
          currentStartIdx = j;
          break;
        }
      }
      hiddenLinesBetweenHunks.push(currentStartIdx - prevEndIdx);
      prevEndIdx = currentStartIdx + hunks[i].lines.length;
    }

    // 마지막 hunk 이후 숨겨진 라인
    hiddenLinesBetweenHunks.push(lineDiff.length - prevEndIdx);
  }

  return (
    <div translate="no" className="overflow-x-auto font-mono text-sm">
      {hunks.map((hunk, hunkIdx) => (
        <React.Fragment key={hunkIdx}>
          {/* 이전 hunk와의 간격 (숨겨진 라인) */}
          {hiddenLinesBetweenHunks[hunkIdx] > 0 && (
            <CollapsedSection
              hiddenCount={hiddenLinesBetweenHunks[hunkIdx]}
              expandText={expandText}
              collapseText={collapseText}
              gapKey={`before-${hunkIdx}`}
              isExpanded={expandedGaps.has(`before-${hunkIdx}`)}
              onToggle={toggleGap}
              lineDiff={lineDiff}
              startIdx={
                hunkIdx === 0
                  ? 0
                  : findHunkEndIndex(lineDiff, hunks[hunkIdx - 1])
              }
              lineNumWidth={lineNumWidth}
            />
          )}

          {/* Hunk 헤더 */}
          <div className="border-b border-line bg-info-surface px-3 py-1 text-xs text-info-text">
            @@ -{hunk.startLeft},{hunk.countLeft} +{hunk.startRight},
            {hunk.countRight} @@
          </div>

          {/* Hunk 라인들 */}
          {hunk.lines.map((line, lineIdx) => (
            <HunkLine key={lineIdx} line={line} lineNumWidth={lineNumWidth} />
          ))}
        </React.Fragment>
      ))}

      {/* 마지막 hunk 이후 숨겨진 라인 */}
      {hunks.length > 0 && hiddenLinesBetweenHunks[hunks.length] > 0 && (
        <CollapsedSection
          hiddenCount={hiddenLinesBetweenHunks[hunks.length]}
          expandText={expandText}
          collapseText={collapseText}
          gapKey={`after-${hunks.length - 1}`}
          isExpanded={expandedGaps.has(`after-${hunks.length - 1}`)}
          onToggle={toggleGap}
          lineDiff={lineDiff}
          startIdx={findHunkEndIndex(lineDiff, hunks[hunks.length - 1])}
          lineNumWidth={lineNumWidth}
        />
      )}
    </div>
  );
};

function findHunkEndIndex(lineDiff: LineDiffEntry[], hunk: Hunk): number {
  const lastLine = hunk.lines[hunk.lines.length - 1];
  for (let i = 0; i < lineDiff.length; i++) {
    if (lineDiff[i] === lastLine) {
      return i + 1;
    }
  }
  return 0;
}

const HunkLine: React.FC<{
  line: LineDiffEntry;
  lineNumWidth: number;
}> = ({ line, lineNumWidth }) => {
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
      {/* 왼쪽 라인 번호 */}
      <div className={numberClass}>
        {line.leftLineNum?.toString().padStart(lineNumWidth, ' ') || ''}
      </div>
      {/* 오른쪽 라인 번호 */}
      <div className={numberClass}>
        {line.rightLineNum?.toString().padStart(lineNumWidth, ' ') || ''}
      </div>
      {/* 접두사 (+, -, 공백) */}
      <div className="w-5 shrink-0 py-0.5 text-center font-semibold">
        {prefix}
      </div>
      {/* 라인 내용 */}
      <div className="min-w-0 flex-1 py-0.5 pr-3 break-all whitespace-pre-wrap">
        {line.content || ' '}
      </div>
    </div>
  );
};

const CollapsedSection: React.FC<{
  hiddenCount: number;
  expandText: string;
  collapseText: string;
  gapKey: string;
  isExpanded: boolean;
  onToggle: (key: string) => void;
  lineDiff: LineDiffEntry[];
  startIdx: number;
  lineNumWidth: number;
}> = ({
  hiddenCount,
  expandText,
  collapseText,
  gapKey,
  isExpanded,
  onToggle,
  lineDiff,
  startIdx,
  lineNumWidth,
}) => {
  const { locale } = useI18n();
  const hiddenLines = isExpanded
    ? lineDiff.slice(startIdx, startIdx + hiddenCount)
    : [];
  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        icon={isExpanded ? ChevronUp : ChevronDown}
        aria-expanded={isExpanded}
        onClick={() => onToggle(gapKey)}
        className="w-full rounded-none bg-surface-muted font-sans text-xs focus-visible:-outline-offset-2"
      >
        {isExpanded ? collapseText : expandText.replace('{n}', formatNumber(hiddenCount, locale))}
      </Button>
      {hiddenLines.map((line, idx) => (
        <HunkLine key={idx} line={line} lineNumWidth={lineNumWidth} />
      ))}
    </div>
  );
};

export const diffTool: ToolModule<DiffToolState> = {
  defaultState: DEFAULT_STATE,
  Component: DiffTool,
};
