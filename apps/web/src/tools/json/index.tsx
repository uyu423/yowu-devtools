/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolDefinition } from '@/tools/types';
import { FileJson, ListTree, Rows4, Text, Copy, Maximize2, Minimize2 } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileInput } from '@/components/common/FileInput';
import { FileDownload } from '@/components/common/FileDownload';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ResizablePanels } from '@/components/common/ResizablePanels';
import { JsonTreeView } from '@/components/common/JsonTreeView';
import { LargeTextView } from '@/components/common/LargeTextView';
import { getMimeType } from '@/lib/fileUtils';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select } from '@/components/ui/Select';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useResolvedTheme } from '@/hooks/useThemeHooks';
import { describeWorkerError, useWebWorker, shouldUseWorkerForText } from '@/hooks/useWebWorker';
import { useI18n } from '@/hooks/useI18nHooks';
import { useTextSearch } from '@/hooks/useTextSearch';
import { copyToClipboard } from '@/lib/clipboard';
import { indexJsonLines, type JsonLines } from '@/lib/jsonLines';
import { cn } from '@/lib/utils';
import { formatJson, type JsonFormatRequest } from './formatJson';
import { SearchBar } from './SearchBar';
import 'react-json-view-lite/dist/index.css';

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

interface ParseResult {
  formatted: string;
  minified: string;
  lines?: JsonLines;
  error: string | null;
}

const JsonTool: React.FC = () => {
  const { t } = useI18n();
  const resolvedTheme = useResolvedTheme();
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

  const isDark = resolvedTheme === 'dark';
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
  const {
    search,
    position: searchPosition,
    count: matchCount,
    isSearching,
    move: moveToMatch,
  } = useTextSearch(isMinified ? parseResult.minified : parseResult.formatted, state.search);
  // The result scrolls inside its panel, which never gets taller than the window
  const resultClassName = cn(
    'flex-1 min-h-0 mx-px mb-4 px-4',
    isRightPanelExpanded ? 'max-h-[85dvh]' : 'max-h-[70dvh]'
  );

  const hasInput = Boolean(state.input.trim());
  // Every valid document has text, even if its value is 0, false, null or ""
  const isValid = !!parseResult.formatted && !parseResult.error;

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
        expandRightPanel={isRightPanelExpanded}
        leftPanel={
          <div className="flex flex-col flex-1 min-h-0">
            <div className="mb-3 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400 shrink-0">
              <div className="flex items-center gap-2">
                <OptionLabel
                  tooltip={t('tool.json.indentTooltip')}
                  className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
                >
                  {t('common.indent')}
                </OptionLabel>
                <Select
                  value={String(state.indent) as '2' | '4'}
                  onChange={(val) => updateState({ indent: Number(val) as 2 | 4 })}
                  options={[
                    { value: '2', label: t('common.spaces2') },
                    { value: '4', label: t('common.spaces4') },
                  ]}
                  size="sm"
                />
              </div>

              <CheckboxWithLabel
                checked={state.sortKeys}
                onChange={(checked) => updateState({ sortKeys: checked })}
                useTransitionOnChange
                label={
                  <OptionLabel tooltip={t('tool.json.sortKeysTooltip')}>
                    {t('tool.json.sortKeys')}
                  </OptionLabel>
                }
              />

              <label className="flex items-center gap-2">
                <OptionLabel
                  tooltip={t('tool.json.treeDepthTooltip')}
                  className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
                >
                  {t('tool.json.treeDepth')}
                </OptionLabel>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={Math.min(expandLevel, 6)}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    updateState({ expandLevel: value });
                  }}
                />
                <span className="tabular-nums text-xs text-gray-500 dark:text-gray-400 min-w-[3ch] text-right">
                  {expandLevel === Infinity ? '∞' : expandLevel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateState({
                      expandLevel: expandLevel === Infinity ? 6 : null,
                    })
                  }
                  className={`text-xs px-2 py-0.5 rounded transition ${
                    expandLevel === Infinity
                      ? 'bg-blue-600 dark:bg-blue-700 text-white'
                      : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30'
                  }`}
                  title={
                    expandLevel === Infinity
                      ? t('tool.json.setToLevel').replace('{n}', '6')
                      : t('tool.json.expandAllLevels')
                  }
                >
                  ∞
                </button>
              </label>
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <EditorPanel
                title={t('tool.json.inputTitle')}
                value={state.input}
                onChange={(val) => updateState({ input: val })}
                mode="json"
                placeholder={t('tool.json.inputPlaceholder')}
                status={
                  !hasInput ? 'default' : parseResult.error ? 'error' : 'success'
                }
                className="flex-1 min-h-[140px] lg:min-h-0"
              />
              <p
                role="status"
                className="mt-2 text-xs text-gray-500 dark:text-gray-400 empty:hidden"
              >
                {state.input.length > MAX_STORED_INPUT_LENGTH && t('tool.json.inputNotSaved')}
              </p>
              <div className="mt-3">
                <FileInput
                  onFileLoad={(content) => {
                    updateState({ input: content });
                  }}
                  accept=".json,application/json"
                  maxSize={MAX_FILE_SIZE}
                  className="w-full"
                />
              </div>

              {/* AdSense - After File Upload Box */}
              <div className="mt-4">
                <GoogleAdsenseBlock />
              </div>
            </div>
          </div>
        }
        rightPanel={
          <div className="flex flex-col flex-1 min-h-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex gap-1 rounded-lg border dark:border-gray-700 bg-white dark:bg-gray-800 p-1 text-sm font-medium shadow-sm">
                {[
                  { key: 'tree', label: t('tool.json.viewTree'), icon: ListTree },
                  { key: 'pretty', label: t('tool.json.viewPretty'), icon: Rows4 },
                  { key: 'minified', label: t('tool.json.viewMinified'), icon: Text },
                ].map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    className={`flex items-center gap-1 rounded-md px-3 py-1.5 transition ${
                      state.viewMode === key
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                    onClick={() =>
                      updateState({ viewMode: key as JsonToolState['viewMode'] })
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
              <SearchBar
                query={state.search}
                onQueryChange={(value) => updateState({ search: value })}
                position={searchPosition}
                count={matchCount}
                isSearching={isSearching || isProcessing || !isValid}
                onMove={moveToMatch}
              />
            </div>

            <div className="flex-1 min-h-0 flex flex-col rounded-md border dark:border-gray-700 bg-white dark:bg-gray-800 shadow-inner overflow-hidden">
              {!hasInput && (
                <div className="p-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t('tool.json.pasteJsonHint')}
                  </p>
                </div>
              )}
              {isProcessing && (
                <div className="p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 dark:border-gray-600 border-t-blue-600 dark:border-t-blue-400"></div>
                    {t('tool.json.processingLargeJson')}
                  </div>
                </div>
              )}
              {!isProcessing && parseResult.error && (
                <div className="p-4">
                  <ErrorBanner
                    message={t('tool.json.jsonParsingFailed')}
                    details={parseResult.error}
                  />
                </div>
              )}
              {isValid &&
                state.viewMode === 'tree' && (
                  <div className="flex flex-col flex-1 min-h-0">
                    <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('tool.json.treeView')}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            isValid &&
                            copyToClipboard(
                              parseResult.formatted,
                              t('tool.json.copiedJson'),
                              t('common.unableToCopy')
                            )
                          }
                          disabled={!isValid}
                          className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title={t('tool.json.copyJson')}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setIsRightPanelExpanded(!isRightPanelExpanded)}
                          className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                          title={isRightPanelExpanded ? t('common.exitFullscreen') : t('common.fullscreen')}
                        >
                          {isRightPanelExpanded ? (
                            <Minimize2 className="w-4 h-4" />
                          ) : (
                            <Maximize2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <JsonTreeView
                      text={parseResult.formatted}
                      lines={lines}
                      expandLevel={expandLevel}
                      isDark={isDark}
                      search={search}
                      className={resultClassName}
                    />
                  </div>
                )}
              {!parseResult.error &&
                state.viewMode !== 'tree' &&
                parseResult.formatted && (
                  <div className="flex flex-col flex-1 min-h-0">
                    <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {state.viewMode === 'pretty' ? t('tool.json.prettyJson') : t('tool.json.minifiedJson')}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            isValid &&
                            copyToClipboard(
                              state.viewMode === 'pretty'
                                ? parseResult.formatted
                                : parseResult.minified,
                              state.viewMode === 'pretty'
                                ? t('tool.json.copiedPrettyJson')
                                : t('tool.json.copiedMinifiedJson'),
                              t('common.unableToCopy')
                            )
                          }
                          disabled={!isValid}
                          className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title={`${t('common.copy')} ${state.viewMode === 'pretty' ? t('tool.json.viewPretty') : t('tool.json.viewMinified')} JSON`}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setIsRightPanelExpanded(!isRightPanelExpanded)}
                          className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                          title={isRightPanelExpanded ? t('common.exitFullscreen') : t('common.fullscreen')}
                        >
                          {isRightPanelExpanded ? (
                            <Minimize2 className="w-4 h-4" />
                          ) : (
                            <Maximize2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <LargeTextView
                      key={state.viewMode}
                      text={isMinified ? parseResult.minified : parseResult.formatted}
                      lines={isMinified ? undefined : lines}
                      label={isMinified ? t('tool.json.minifiedJson') : t('tool.json.prettyJson')}
                      search={search}
                      className={resultClassName}
                    />
                  </div>
                )}
            </div>
          </div>
        }
      />

      <ActionBar className="mt-6 flex-wrap justify-end border-t dark:border-gray-700 pt-4 shrink-0">
        <div className="flex flex-wrap gap-2">
          <FileDownload
            content={parseResult.formatted || ''}
            fileName="output.json"
            mimeType={getMimeType('json')}
            disabled={!isValid}
            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {t('tool.json.downloadPretty')}
          </FileDownload>
          <FileDownload
            content={parseResult.minified || ''}
            fileName="output.min.json"
            mimeType={getMimeType('json')}
            disabled={!isValid}
            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {t('tool.json.downloadMinified')}
          </FileDownload>
        </div>
      </ActionBar>
    </div>
  );
};

export const jsonTool: ToolDefinition<JsonToolState> = {
  id: 'json',
  title: 'JSON Viewer',
  description: 'Pretty print and traverse JSON',
  path: '/json',
  icon: FileJson,
  keywords: ['json', 'viewer', 'formatter', 'prettify', 'parse', 'tree', 'beautify'],
  category: 'viewer',
  defaultState: DEFAULT_STATE,
  Component: JsonTool,
};
