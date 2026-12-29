import { useDeferredValue, useMemo } from 'react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { FileDownload } from '@/components/common/FileDownload';
import { Panel } from '@/components/common/Panel';
import { getMimeType } from '@/lib/fileUtils';
import { formatNumber } from '@/lib/format';
import { useI18n } from '@/hooks/useI18nHooks';
import { Badge } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { useToolSetup } from '@/hooks/useToolSetup';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { SplitPanes, UnifiedPane } from './components/CharacterPanes';
import { HunkPane } from './components/HunkPane';
import { DEFAULT_STATE, type DiffToolState } from './state';
import {
  computeLineDiff,
  countChangedCharacters,
  countChangedLines,
  createUnifiedDiff,
} from './textDiff';
import { useCharacterDiff } from './useCharacterDiff';

const FILE_LIMITS = { accept: '.txt,text/plain', maxSize: 50 * 1024 * 1024 };

export function DiffTool() {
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

  // The worker only serves the character views; lines are compared below
  const {
    hasDiff,
    segments,
    isCalculating,
    error: characterError,
  } = useCharacterDiff({
    typedLeft: state.left,
    typedRight: state.right,
    left: debouncedLeft,
    right: debouncedRight,
    options: ignoreOptions,
    isShown: state.view !== 'hunk',
  });

  const characterCounts = useMemo(() => countChangedCharacters(segments), [segments]);

  const lineDiff = useMemo(() => {
    if (!hasDiff) return [];
    return computeLineDiff(debouncedLeft, debouncedRight, ignoreOptions);
  }, [hasDiff, debouncedLeft, debouncedRight, ignoreOptions]);

  const lineCounts = useMemo(() => countChangedLines(lineDiff), [lineDiff]);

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
      ? [lineCounts, 'tool.diff.addedLines', 'tool.diff.removedLines']
      : [characterCounts, 'tool.diff.addedChars', 'tool.diff.removedChars'];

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
              <SplitPanes segments={segments} />
            )}
            {segments.length > 0 && hasDiff && state.view === 'unified' && (
              <UnifiedPane segments={segments} />
            )}
            {hasDiff && state.view === 'hunk' && (
              <HunkPane lineDiff={lineDiff} contextLines={state.contextLines} />
            )}
          </Panel>
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
