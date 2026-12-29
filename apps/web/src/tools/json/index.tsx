/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import {
  Infinity as InfinityIcon,
  ListTree,
  Maximize2,
  Minimize2,
  Rows4,
  Text,
} from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileDownload } from '@/components/common/FileDownload';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ResizablePanels } from '@/components/common/ResizablePanels';
import { JsonTreeView } from '@/components/common/JsonTreeView';
import { LargeTextView } from '@/components/common/LargeTextView';
import { getMimeType } from '@/lib/fileUtils';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { describeWorkerError, useWebWorker, shouldUseWorkerForText } from '@/hooks/useWebWorker';
import { useI18n } from '@/hooks/useI18nHooks';
import { useTextSearch } from '@/hooks/useTextSearch';
import { indexJsonLines, type JsonLines } from '@/lib/jsonLines';
import { cn } from '@/lib/utils';
import { formatJson, type JsonFormatRequest } from './formatJson';
import { SearchBar } from './SearchBar';

interface JsonToolState {
  input: string;
  indent: 2 | 4;
  sortKeys: boolean;
  viewMode: 'tree' | 'pretty' | 'minified';
  /** null opens every level: JSON cannot store Infinity */
  expandLevel: number | null;
  search: string;
}

// Vite only bundles a worker when "new Worker(new URL(...))" is written in one piece
const createJsonWorker = () =>
  new Worker(new URL('../../workers/json-parser.worker.ts', import.meta.url), {
    type: 'module',
  });

const DEFAULT_STATE: JsonToolState = {
  input: '',
  indent: 2,
  sortKeys: false,
  viewMode: 'tree',
  expandLevel: 5,
  search: '',
};

/** With 20 MB each step on the main thread still takes well below a second */
const MAX_FILE_SIZE = 20 * 1024 * 1024;

/** The input is written to localStorage on every change, which blocks the page */
const MAX_STORED_INPUT_LENGTH = 1_000_000;

const withoutLargeInput = (state: JsonToolState): JsonToolState =>
  state.input.length > MAX_STORED_INPUT_LENGTH ? { ...state, input: '' } : state;

/** Texts of each view */
const VIEWS = {
  tree: {
    title: 'tool.json.treeView',
    copy: 'tool.json.copyJson',
    copied: 'tool.json.copiedJson',
  },
  pretty: {
    title: 'tool.json.prettyJson',
    copy: 'tool.json.copyPrettyJson',
    copied: 'tool.json.copiedPrettyJson',
  },
  minified: {
    title: 'tool.json.minifiedJson',
    copy: 'tool.json.copyMinifiedJson',
    copied: 'tool.json.copiedMinifiedJson',
  },
};

interface ParseResult {
  formatted: string;
  minified: string;
  lines?: JsonLines;
  error: string | null;
}

const JsonTool: React.FC = () => {
  const { t } = useI18n();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<JsonToolState>('json', DEFAULT_STATE, {
      // Exclude 'search' field as it's UI-only state
      shareStateFilter: ({
        input,
        indent,
        sortKeys,
        viewMode,
        expandLevel,
      }) => ({
        input,
        indent,
        sortKeys,
        viewMode,
        expandLevel,
      }),
      storedStateFilter: withoutLargeInput,
    });

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.json.title'),
  });

  const [isRightPanelExpanded, setIsRightPanelExpanded] = React.useState(false);
  const debouncedInput = useDebouncedValue(state.input, 300);

  // Worker 사용 여부 결정 (디바운싱 전 state.input을 기준으로 결정하여 붙여넣기 시 즉시 Worker 모드 전환)
  const shouldUseWorker = React.useMemo(
    () => shouldUseWorkerForText(state.input, 1_000_000, 10_000),
    [state.input]
  );

  const expandLevel = state.expandLevel ?? Infinity;

  const workerRequest = useMemo(() => {
    if (!shouldUseWorker || !debouncedInput.trim()) {
      return null;
    }
    return {
      input: debouncedInput,
      indent: state.indent,
      sortKeys: state.sortKeys,
    };
  }, [shouldUseWorker, debouncedInput, state.indent, state.sortKeys]);

  // Worker를 사용한 파싱
  const { result: workerResult, isProcessing, error: workerError } = useWebWorker<
    JsonFormatRequest,
    Partial<ParseResult> & { success: boolean }
  >({
    workerUrl: createJsonWorker,
    shouldUseWorker: shouldUseWorker && !!debouncedInput.trim(),
    request: workerRequest,
    timeout: 10_000, // 10 seconds timeout
  });
  const workerErrorText = describeWorkerError(workerError, t);

  // Worker 결과를 파싱 결과 형식으로 변환
  const workerParseResult = React.useMemo((): ParseResult => {
    // The hook reports failures and timeouts through error, not through result
    return {
      formatted: workerResult?.formatted ?? '',
      minified: workerResult?.minified ?? '',
      lines: workerResult?.lines,
      error: workerErrorText,
    };
  }, [workerResult, workerErrorText]);

  // 메인 스레드 파싱 (작은 데이터용)
  const mainThreadParseResult = useMemo((): ParseResult => {
    const empty = { formatted: '', minified: '' };
    if (!debouncedInput.trim() || shouldUseWorker) {
      return { ...empty, error: null };
    }

    try {
      const { formatted, minified } = formatJson({
        input: debouncedInput,
        indent: state.indent,
        sortKeys: state.sortKeys,
      });
      return { formatted, minified, error: null };
    } catch (error) {
      return { ...empty, error: (error as Error).message };
    }
  }, [debouncedInput, state.indent, state.sortKeys, shouldUseWorker]);

  // 최종 파싱 결과 (Worker 또는 메인 스레드)
  const parseResult = shouldUseWorker ? workerParseResult : mainThreadParseResult;

  const lines = useMemo(
    () => parseResult.lines ?? indexJsonLines(parseResult.formatted),
    [parseResult.lines, parseResult.formatted]
  );
  const isMinified = state.viewMode === 'minified';
  const shownText = isMinified ? parseResult.minified : parseResult.formatted;
  const {
    search,
    position: searchPosition,
    count: matchCount,
    isSearching,
    move: moveToMatch,
  } = useTextSearch(shownText, state.search);

  const hasInput = Boolean(state.input.trim());
  // Every valid document has text, even if its value is 0, false, null or ""
  const isValid = !!parseResult.formatted && !parseResult.error;
  const view = VIEWS[state.viewMode];
  /** The result scrolls inside its panel */
  const resultClassName = 'min-h-0 flex-1 px-3 py-2';

  const options = (
    <ActionBar className="shrink-0 gap-x-4 gap-y-2 p-2">
      <SegmentedControl
        label={t('common.view')}
        size="sm"
        options={[
          {
            value: 'tree',
            label: t('tool.json.viewTree'),
            icon: <ListTree aria-hidden className="size-4" />,
          },
          {
            value: 'pretty',
            label: t('tool.json.viewPretty'),
            icon: <Rows4 aria-hidden className="size-4" />,
          },
          {
            value: 'minified',
            label: t('tool.json.viewMinified'),
            icon: <Text aria-hidden className="size-4" />,
          },
        ]}
        value={state.viewMode}
        onChange={(viewMode) => updateState({ viewMode })}
      />
      <div className="flex items-center gap-2">
        <OptionLabel tooltip={t('tool.json.indentTooltip')}>
          {t('common.indent')}
        </OptionLabel>
        <Select
          label={t('common.indent')}
          value={String(state.indent) as '2' | '4'}
          onChange={(val) => updateState({ indent: Number(val) as 2 | 4 })}
          options={[
            { value: '2', label: t('common.spaces2') },
            { value: '4', label: t('common.spaces4') },
          ]}
        />
      </div>
      <CheckboxWithLabel
        checked={state.sortKeys}
        onChange={(checked) => updateState({ sortKeys: checked })}
        useTransitionOnChange
        label={t('tool.json.sortKeys')}
        help={t('tool.json.sortKeysTooltip')}
      />
      <div className="flex flex-wrap items-center gap-x-2">
        <OptionLabel tooltip={t('tool.json.treeDepthTooltip')}>
          {t('tool.json.treeDepth')}
        </OptionLabel>
        <input
          type="range"
          aria-label={t('tool.json.treeDepth')}
          min={1}
          max={6}
          value={Math.min(expandLevel, 6)}
          onChange={(e) => updateState({ expandLevel: Number(e.target.value) })}
          className={cn(
            'h-6 w-24 cursor-pointer rounded-sm accent-accent',
            FOCUS_RING
          )}
        />
        <span className="min-w-[2ch] text-right text-xs text-muted tabular-nums">
          {expandLevel === Infinity ? '∞' : expandLevel}
        </span>
        <IconButton
          icon={InfinityIcon}
          size="sm"
          label={
            expandLevel === Infinity
              ? t('tool.json.setToLevel').replace('{n}', '6')
              : t('tool.json.expandAllLevels')
          }
          onClick={() =>
            updateState({ expandLevel: expandLevel === Infinity ? 6 : null })
          }
        />
      </div>
    </ActionBar>
  );

  return (
    <div className="flex min-h-full flex-col p-4 md:p-6 max-w-[90rem] mx-auto overflow-hidden">
      <ToolHeader
        title={t('tool.json.title')}
        description={t('tool.json.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <ResizablePanels
        storageKey="json:ui:panel-width"
        initialLeftWidth={50}
        minLeftWidth={25}
        maxLeftWidth={75}
        splitFrom="xl"
        expandRightPanel={isRightPanelExpanded}
        // A height of its own, so that a long result scrolls and the ad below stays
        className={cn(
          'flex-none',
          isRightPanelExpanded ? 'xl:h-[85dvh]' : 'xl:h-[max(34rem,68dvh)]'
        )}
        leftPanel={
          <div className="flex min-h-0 flex-1 flex-col">
            <EditorPanel
              title={t('tool.json.inputTitle')}
              value={state.input}
              onChange={(val) => updateState({ input: val })}
              mode="json"
              placeholder={t('tool.json.inputPlaceholder')}
              status={hasInput && parseResult.error ? 'error' : 'default'}
              file={{
                onLoad: (content) => updateState({ input: content }),
                accept: '.json,application/json',
                maxSize: MAX_FILE_SIZE,
              }}
              className="h-48 xl:h-auto xl:min-h-0 xl:flex-1"
            />
            <p role="status" className="mt-2 text-xs text-muted empty:hidden">
              {state.input.length > MAX_STORED_INPUT_LENGTH && t('tool.json.inputNotSaved')}
            </p>
          </div>
        }
        rightPanel={
          <div
            className={cn(
              'flex min-h-0 flex-1 flex-col gap-3',
              isRightPanelExpanded && 'h-[85dvh] flex-none xl:h-auto xl:flex-1'
            )}
          >
            {options}
            {/* One height with and without an error */}
            <div
              className={cn(
                'flex flex-col gap-3 xl:h-auto xl:min-h-0 xl:flex-1',
                isRightPanelExpanded ? 'min-h-0 flex-1' : 'h-96'
              )}
            >
              {!isProcessing && parseResult.error && (
                <ErrorBanner
                  className="shrink-0"
                  message={t('tool.json.jsonParsingFailed')}
                  details={parseResult.error}
                />
              )}
              <Panel
                title={isValid ? t(view.title) : t('common.result')}
                className="min-h-0 flex-1"
                contentClassName="flex flex-col"
                actions={
                  <>
                    <FileDownload
                      content={parseResult.formatted}
                      fileName="output.json"
                      mimeType={getMimeType('json')}
                      disabled={!isValid}
                      size="sm"
                      className="my-0.5 px-2 pointer-coarse:min-h-11"
                    >
                      {t('tool.json.downloadPretty')}
                    </FileDownload>
                    <FileDownload
                      content={parseResult.minified}
                      fileName="output.min.json"
                      mimeType={getMimeType('json')}
                      disabled={!isValid}
                      size="sm"
                      className="my-0.5 px-2 pointer-coarse:min-h-11"
                    >
                      {t('tool.json.downloadMinified')}
                    </FileDownload>
                    <CopyButton
                      value={shownText}
                      label={t(view.copy)}
                      message={t(view.copied)}
                      disabled={!isValid}
                      size="sm"
                      className="pointer-coarse:size-11"
                    />
                    <IconButton
                      icon={isRightPanelExpanded ? Minimize2 : Maximize2}
                      label={t(
                        isRightPanelExpanded
                          ? 'common.exitFullscreen'
                          : 'common.fullscreen'
                      )}
                      size="sm"
                      onClick={() =>
                        setIsRightPanelExpanded(!isRightPanelExpanded)
                      }
                    />
                  </>
                }
              >
                <div className="shrink-0 border-b border-line px-3 py-1.5">
                  <SearchBar
                    query={state.search}
                    onQueryChange={(value) => updateState({ search: value })}
                    position={searchPosition}
                    count={matchCount}
                    isSearching={isSearching || isProcessing || !isValid}
                    onMove={moveToMatch}
                  />
                </div>
                {!hasInput && (
                  <EmptyState className="flex-1">
                    {t('tool.json.pasteJsonHint')}
                  </EmptyState>
                )}
                {isProcessing && (
                  <Spinner
                    label={t('tool.json.processingLargeJson')}
                    className="p-4"
                  />
                )}
                {isValid &&
                  (state.viewMode === 'tree' ? (
                    <JsonTreeView
                      text={parseResult.formatted}
                      lines={lines}
                      expandLevel={expandLevel}
                      search={search}
                      className={resultClassName}
                    />
                  ) : (
                    <LargeTextView
                      key={state.viewMode}
                      text={shownText}
                      lines={isMinified ? undefined : lines}
                      label={t(view.title)}
                      search={search}
                      className={resultClassName}
                    />
                  ))}
              </Panel>
            </div>
          </div>
        }
      />

      <GoogleAdsenseBlock />
    </div>
  );
};

export const jsonTool: ToolModule<JsonToolState> = {
  defaultState: DEFAULT_STATE,
  Component: JsonTool,
};
