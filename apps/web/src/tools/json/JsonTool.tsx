import { useDeferredValue, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FileDownload } from '@/components/common/FileDownload';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ResizablePanels } from '@/components/common/ResizablePanels';
import { JsonTreeView } from '@/components/common/JsonTreeView';
import { LargeTextView } from '@/components/common/LargeTextView';
import { getMimeType } from '@/lib/fileUtils';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Spinner } from '@/components/ui/Spinner';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/hooks/useI18nHooks';
import { useTextSearch } from '@/hooks/useTextSearch';
import { MAX_STORED_TEXT_LENGTH } from '@/lib/toolStateStore';
import { cn } from '@/lib/utils';
import { JsonOptions } from './components/JsonOptions';
import { SearchBar } from './components/SearchBar';
import { DEFAULT_STATE, shareStateFilter, type JsonToolState } from './state';
import { useJsonFormat } from './useJsonFormat';

/** With 20 MB each step on the main thread still takes well below a second */
const MAX_FILE_SIZE = 20 * 1024 * 1024;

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

export function JsonTool() {
  const { t } = useI18n();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<JsonToolState>('json', DEFAULT_STATE, {
      shareStateFilter,
      isLargeTextNoted: true,
    });

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.json.title'),
  });

  const [isRightPanelExpanded, setIsRightPanelExpanded] = useState(false);
  const debouncedInput = useDebouncedValue(state.input, 300);
  // The checkbox answers at once, the sorted result follows
  const sortKeys = useDeferredValue(state.sortKeys);

  const { formatted, minified, error, lines, isProcessing } = useJsonFormat({
    typedInput: state.input,
    input: debouncedInput,
    indent: state.indent,
    sortKeys,
  });

  const expandLevel = state.expandLevel ?? Infinity;
  const isMinified = state.viewMode === 'minified';
  const shownText = isMinified ? minified : formatted;
  const {
    search,
    position: searchPosition,
    count: matchCount,
    isSearching,
    move: moveToMatch,
  } = useTextSearch(shownText, state.search);

  const hasInput = Boolean(state.input.trim());
  // Every valid document has text, even if its value is 0, false, null or ""
  const isValid = !!formatted && !error;
  const view = VIEWS[state.viewMode];
  /** The result scrolls inside its panel */
  const resultClassName = 'min-h-0 flex-1 px-3 py-2';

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
              status={hasInput && error ? 'error' : 'default'}
              file={{
                onLoad: (content) => updateState({ input: content }),
                accept: '.json,application/json',
                maxSize: MAX_FILE_SIZE,
              }}
              className="h-48 xl:h-auto xl:min-h-0 xl:flex-1"
            />
            <p role="status" className="mt-2 text-xs text-muted empty:hidden">
              {state.input.length > MAX_STORED_TEXT_LENGTH && t('common.inputNotSaved')}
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
            <JsonOptions
              state={state}
              isSorting={sortKeys !== state.sortKeys}
              onChange={updateState}
            />
            {/* One height with and without an error */}
            <div
              className={cn(
                'flex flex-col gap-3 xl:h-auto xl:min-h-0 xl:flex-1',
                isRightPanelExpanded ? 'min-h-0 flex-1' : 'h-96'
              )}
            >
              {!isProcessing && error && (
                <ErrorBanner
                  className="shrink-0"
                  message={t('tool.json.jsonParsingFailed')}
                  details={error}
                />
              )}
              <Panel
                title={isValid ? t(view.title) : t('common.result')}
                className="min-h-0 flex-1"
                contentClassName="flex flex-col"
                actions={
                  <>
                    <FileDownload
                      content={formatted}
                      fileName="output.json"
                      mimeType={getMimeType('json')}
                      disabled={!isValid}
                      size="sm"
                      className="my-0.5 px-2 pointer-coarse:min-h-11"
                    >
                      {t('tool.json.downloadPretty')}
                    </FileDownload>
                    <FileDownload
                      content={minified}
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
                      text={formatted}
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
}
