/* eslint-disable react-refresh/only-export-components */
/**
 * API Response Diff Tool
 * Compare API responses from two domains
 */

import type {
  ApiDiffState,
  HttpMethod,
  KeyValuePair,
  ResponseTab,
} from './types';
import { DEFAULT_STATE, createEmptyKeyValue } from './constants';
import {
  HistorySidebar,
  ResultBanner,
  SidePanel,
  TopSharedPanel,
} from './components';
import React, {
  useCallback,
  useMemo,
  useState,
} from 'react';
import { compareResponses, sanitizePathAndParams } from './utils';
import { useApiDiffExecutor, useDomainPresets, useHistory } from './hooks';

// Not from the index file: that would load all components of the API Tester
import { CorsModal } from '../api-tester/components/CorsModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ShareModal } from '@/components/common/ShareModal';
import type { ToolModule } from '../types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { removeSecrets } from '@/lib/secrets';
import { toast } from 'sonner';
import { useCorsAllowlist } from '../api-tester/hooks';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useI18n } from '@/hooks/useI18nHooks';
import { useShareModal } from '@/hooks/useShareModal';
import { useToolState } from '@/hooks/useToolState';

// Note: Data transfer from API Tester is handled via location.state in useToolState

const removeSharedSecrets = (shared: Partial<ApiDiffState>) =>
  removeSecrets((filter) => ({
    ...shared,
    domainA: filter.url(shared.domainA ?? ''),
    domainB: filter.url(shared.domainB ?? ''),
    path: filter.url(shared.path ?? ''),
    params: filter.pairs(shared.params ?? [], 'parameter'),
    headers: filter.pairs(shared.headers ?? [], 'header'),
    body: filter.body(shared.body ?? ''),
  }));

const ApiDiffTool: React.FC = () => {
  const { t } = useI18n();

  // History sidebar visibility state
  const [showHistory, setShowHistory] = useState(false);

  // Toggle history sidebar
  const handleToggleHistory = useCallback(() => {
    setShowHistory((prev) => !prev);
  }, []);

  // Domain presets
  const {
    presets,
    addPreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  } = useDomainPresets();

  // API executor
  const {
    isLoading,
    executeRequests,
    cancelRequests,
    extensionStatus,
    checkExtension,
  } = useApiDiffExecutor();

  // CORS allowlist
  const { isAllowed: isCorsAllowed, addOrigin: addCorsOrigin } =
    useCorsAllowlist();

  // CORS modal state
  const [corsModalOpen, setCorsModalOpen] = useState(false);

  // History
  const {
    items: historyItems,
    addItem: addHistoryItem,
    deleteItem: deleteHistoryItem,
    clearAll: clearAllHistory,
    loadItem: loadHistoryItem,
  } = useHistory();

  const {
    state,
    updateState,
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
  } = useToolState<ApiDiffState>('api-diff', DEFAULT_STATE, {
    shareStateFilter: ({
      method,
      path,
      params,
      headers,
      body,
      domainA,
      domainB,
      includeCookies,
    }) => ({
      method,
      path,
      params: params.filter((p) => p.key.trim() || p.value.trim()),
      headers: headers.filter((h) => h.key.trim() || h.value.trim()),
      body,
      domainA,
      domainB,
      includeCookies,
    }),
    removeSecrets: removeSharedSecrets,
  });

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.apiDiff.title'),
  });

  // Comparison result
  const comparison = useMemo(() => {
    if (!state.responseA && !state.responseB) return null;
    return compareResponses(state.responseA, state.responseB);
  }, [state.responseA, state.responseB]);

  // Determine which URL had CORS error
  const corsErrorUrl = useMemo(() => {
    if (state.responseA?.error?.code === 'CORS_ERROR') {
      return state.domainA;
    }
    if (state.responseB?.error?.code === 'CORS_ERROR') {
      return state.domainB;
    }
    return null;
  }, [state.responseA, state.responseB, state.domainA, state.domainB]);

  // Handle execute with automatic CORS bypass for allowed origins
  const handleExecute = useCallback(
    async (forceExtension = false) => {
      if (isLoading) {
        // Cancel
        cancelRequests();
        return;
      }

      // Validation
      if (!state.path.trim()) {
        toast.error(t('tool.apiDiff.validation.pathRequired'));
        return;
      }
      if (!state.domainA.trim() || !state.domainB.trim()) {
        toast.error(t('tool.apiDiff.validation.domainsRequired'));
        return;
      }

      // Sanitize path: extract query params from path and merge with existing params
      const { sanitizedPath, mergedParams } = sanitizePathAndParams(
        state.path,
        state.params
      );

      // Update state if path was sanitized (has query params in path)
      let requestState = state;
      if (sanitizedPath !== state.path) {
        updateState({ path: sanitizedPath, params: mergedParams });
        requestState = { ...state, path: sanitizedPath, params: mergedParams };
      }

      // Check if domains are in CORS allowlist - use extension automatically
      const shouldUseExtension =
        forceExtension ||
        (isCorsAllowed(requestState.domainA) &&
          extensionStatus === 'connected') ||
        (isCorsAllowed(requestState.domainB) &&
          extensionStatus === 'connected');

      // Clear previous responses
      updateState({
        responseA: null,
        responseB: null,
      });

      try {
        const { responseA, responseB, cancelled } = await executeRequests(
          requestState,
          shouldUseExtension
        );
        if (cancelled) return;
        updateState({ responseA, responseB });
        // Offer the extension when the browser blocked a direct request
        if (
          [responseA, responseB].some(
            (r) => r.error?.code === 'CORS_ERROR' && r.method === 'direct'
          )
        ) {
          setCorsModalOpen(true);
        }
        // Add to history on success
        addHistoryItem(requestState);
      } catch (error) {
        // The message can quote the URL or a header
        console.error('Request execution failed:', error instanceof Error ? error.name : 'Unknown error');
        toast.error(t('tool.apiTester.errorUnknown'));
      }
    },
    [
      isLoading,
      state,
      cancelRequests,
      executeRequests,
      updateState,
      addHistoryItem,
      t,
      isCorsAllowed,
      extensionStatus,
    ]
  );

  // Handle retry with extension (from CORS modal)
  const handleRetryWithExtension = useCallback(
    async (rememberChoice: boolean) => {
      setCorsModalOpen(false);

      // Clear previous responses
      updateState({
        responseA: null,
        responseB: null,
      });

      // Add to CORS allowlist if user chose to remember
      if (rememberChoice) {
        addCorsOrigin(state.domainA);
        addCorsOrigin(state.domainB);
      }

      // Retry with extension
      handleExecute(true);
    },
    [state.domainA, state.domainB, updateState, addCorsOrigin, handleExecute]
  );

  // Handle reset
  const handleReset = useCallback(() => {
    cancelRequests();
    updateState({
      ...DEFAULT_STATE,
      params: [createEmptyKeyValue()],
      headers: [createEmptyKeyValue()],
    });
  }, [cancelRequests, updateState]);

  // Handle history item select
  const handleHistorySelect = useCallback(
    (item: import('./types').HistoryItem) => {
      const loadedState = loadHistoryItem(item);
      if (loadedState) {
        cancelRequests();
        updateState({
          ...loadedState,
          // Ensure params and headers have at least one empty row
          params:
            loadedState.params && loadedState.params.length > 0
              ? loadedState.params
              : [createEmptyKeyValue()],
          headers:
            loadedState.headers && loadedState.headers.length > 0
              ? loadedState.headers
              : [createEmptyKeyValue()],
          // Reset response state
          responseA: null,
          responseB: null,
        });
        toast.success(t('tool.apiDiff.history.loaded'));
      }
    },
    [loadHistoryItem, cancelRequests, updateState, t]
  );

  // Keyboard shortcuts
  useGlobalKeyDown((e) => {
    // Ctrl/Cmd + Enter: Execute
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading) handleExecute();
    }
    // Esc: Cancel
    if (e.key === 'Escape' && isLoading) {
      e.preventDefault();
      cancelRequests();
    }
  });

  // Handler wrappers
  const handleMethodChange = useCallback(
    (method: HttpMethod) => updateState({ method }),
    [updateState]
  );
  const handlePathChange = useCallback(
    (path: string) => updateState({ path }),
    [updateState]
  );
  const handleParamsChange = useCallback(
    (params: KeyValuePair[]) => updateState({ params }),
    [updateState]
  );
  const handleHeadersChange = useCallback(
    (headers: KeyValuePair[]) => updateState({ headers }),
    [updateState]
  );
  const handleBodyChange = useCallback(
    (body: string) => updateState({ body }),
    [updateState]
  );
  const handleDomainAChange = useCallback(
    (domainA: string) => updateState({ domainA }),
    [updateState]
  );
  const handleDomainBChange = useCallback(
    (domainB: string) => updateState({ domainB }),
    [updateState]
  );
  const handleTabAChange = useCallback(
    (activeTabA: ResponseTab) => updateState({ activeTabA }),
    [updateState]
  );
  const handleTabBChange = useCallback(
    (activeTabB: ResponseTab) => updateState({ activeTabB }),
    [updateState]
  );

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      {/* Header */}
      <ToolHeader
        title={t('tool.apiDiff.title')}
        description={t('tool.apiDiff.description')}
        onReset={handleReset}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      {/* Content */}
      <div className="space-y-4">
        {/* Top Shared Panel (C영역) */}
        <TopSharedPanel
          domainA={state.domainA}
          domainB={state.domainB}
          onDomainAChange={handleDomainAChange}
          onDomainBChange={handleDomainBChange}
          method={state.method}
          path={state.path}
          params={state.params}
          headers={state.headers}
          body={state.body}
          isExecuting={isLoading}
          onMethodChange={handleMethodChange}
          onPathChange={handlePathChange}
          onParamsChange={handleParamsChange}
          onHeadersChange={handleHeadersChange}
          onBodyChange={handleBodyChange}
          onExecute={handleExecute}
          includeCookies={state.includeCookies}
          onIncludeCookiesChange={(includeCookies) =>
            updateState({ includeCookies })
          }
          presets={presets}
          onAddPreset={addPreset}
          onRemovePreset={removePreset}
          onClearAllPresets={clearAllPresets}
          onExportPresets={exportPresets}
          onImportPresets={importPresets}
          extensionStatus={extensionStatus}
          onCheckExtension={checkExtension}
        />

      </div>

      {/* Room for the banner with its table and both panels, so that the ad below stays when
          the responses arrive. Without the banner the panels fill it. */}
      <div className="mt-4 flex flex-col gap-4 lg:min-h-155">
        {/* Result Banner - between input and response panels */}
        <ResultBanner
          comparison={comparison}
          hasResponses={!!(state.responseA || state.responseB)}
          rawBodyA={state.responseA?.rawBody}
          rawBodyB={state.responseB?.rawBody}
        />

        {/* Side Panels (A/B 영역) */}
        <div className="grid grid-cols-1 gap-4 lg:flex-1 lg:grid-cols-2">
          <SidePanel
            side="A"
            domain={state.domainA}
            response={state.responseA}
            activeTab={state.activeTabA}
            onTabChange={handleTabAChange}
            method={state.method}
            path={state.path}
            params={state.params}
            headers={state.headers}
            body={state.body}
            differentFields={comparison?.differentFields}
          />
          <SidePanel
            side="B"
            domain={state.domainB}
            response={state.responseB}
            activeTab={state.activeTabB}
            onTabChange={handleTabBChange}
            method={state.method}
            path={state.path}
            params={state.params}
            headers={state.headers}
            body={state.body}
            differentFields={comparison?.differentFields}
          />
        </div>
      </div>

      <GoogleAdsenseBlock />

      {/* History Sidebar - Overlay */}
      <HistorySidebar
        items={historyItems}
        onSelect={handleHistorySelect}
        onDelete={deleteHistoryItem}
        onClearAll={clearAllHistory}
        isOpen={showHistory}
        onToggle={handleToggleHistory}
      />

      {/* CORS Error Modal */}
      <CorsModal
        isOpen={corsModalOpen}
        onClose={() => setCorsModalOpen(false)}
        onRetryWithExtension={handleRetryWithExtension}
        extensionStatus={extensionStatus}
        targetUrl={corsErrorUrl || undefined}
      />
    </div>
  );
};

// Tool Definition
export const apiDiffTool: ToolModule<ApiDiffState> = {
  defaultState: DEFAULT_STATE,
  Component: ApiDiffTool,
};

export default ApiDiffTool;
