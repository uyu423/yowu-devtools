/* eslint-disable react-refresh/only-export-components */
/**
 * API Burst Test Tool
 *
 * hey CLI-inspired HTTP load testing tool for browser.
 * Reference: https://github.com/rakyll/hey
 */

import {
  AcknowledgmentModal,
  BodyEditor,
  DetailedSummary,
  ErrorsTable,
  ExportButtons,
  HeadersEditor,
  LatencyDistribution,
  LatencyHistogram,
  LoadModeForm,
  NetworkTimingInfo,
  ParamsEditor,
  PreflightWarning,
  RunControlBar,
  StatusCodeChart,
  SummaryCards,
  TabVisibilityWarning,
  TimeSeriesChart,
  UrlMethodInput,
  WarningBanner,
} from './components';
import type {
  ApiBurstTestState,
  BurstBody,
  BurstHeaderItem,
  BurstHttpMethod,
  BurstParamItem,
  BurstProgress,
  BurstTestResults,
  LoadMode,
  RateLimit,
} from './types';
import { Flame } from 'lucide-react';
import { DEFAULT_BURST_STATE, NO_BODY_METHODS, withItemIds } from './types';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { runBurstTest, type RequestExecutor } from './core';

import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Badge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { Tabs } from '@/components/ui/Tabs';
import { removeSecrets } from '@/lib/secrets';
import { cn } from '@/lib/utils';
import { useAbortOnLeave } from '@/hooks/useAbortOnLeave';
// Import extension hook from shared hooks
import { useExtension } from '@/hooks/useExtension';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useI18n } from '@/hooks/useI18nHooks';
import { useShareModal } from '@/hooks/useShareModal';
import { useToolState } from '@/hooks/useToolState';

// Detect OS for keyboard shortcut
const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);

// Statuses that must not have a body; the Response constructor rejects even an empty string
const NULL_BODY_STATUSES = [204, 205, 304];

const removeSharedSecrets = (shared: Partial<ApiBurstTestState>) =>
  removeSecrets((filter) => ({
    ...shared,
    url: filter.url(shared.url ?? ''),
    params: shared.params && filter.pairs(shared.params, 'parameter'),
    headers: shared.headers && filter.pairs(shared.headers, 'header'),
    body: shared.body && {
      ...shared.body,
      text: filter.body(shared.body.text),
    },
  }));

/** Number of parameters or headers that are sent */
const renderCount = (items: { key: string; enabled: boolean }[]) => {
  const count = items.filter((item) => item.enabled && item.key).length;
  return count > 0 && <Badge>{count}</Badge>;
};

const ApiBurstTestTool: React.FC = () => {
  const { t } = useI18n();

  // Tool state (persisted)
  const {
    state,
    updateState,
    resetState,
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
  } = useToolState<ApiBurstTestState>('api-burst-test', DEFAULT_BURST_STATE, {
    shareStateFilter: ({
      url,
      method,
      params,
      headers,
      body,
      concurrency,
      loadMode,
      rateLimit,
      timeoutMs,
      useHttp2,
      bodyHandling,
      sharePrivacy,
    }) => {
      const shareState: Record<string, unknown> = {
        url,
        method,
        concurrency,
        loadMode,
        rateLimit,
        timeoutMs,
        useHttp2,
        bodyHandling,
      };

      // Include params if any
        if (params.length > 0) {
          shareState.params = params
            .filter((p) => p.enabled && p.key)
            .map(({ key, value, enabled }) => ({ key, value, enabled }));
        }

        // Include headers only if privacy allows
        if (sharePrivacy.includeHeaders && headers.length > 0) {
          shareState.headers = headers
            .filter((h) => h.enabled && h.key)
            .map(({ key, value, enabled }) => ({ key, value, enabled }));
        }

      // Include body if not empty
      if (body.text.trim()) {
        shareState.body = body;
      }

      return shareState;
    },
    removeSecrets: removeSharedSecrets,
  });

  const params = React.useMemo(() => withItemIds(state.params), [state.params]);
  const headers = React.useMemo(() => withItemIds(state.headers), [state.headers]);

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.apiBurstTest.title'),
  });

  // Chrome extension status
  const {
    status: extensionStatus,
    checkConnection: checkExtension,
    executeRequest,
  } = useExtension({ autoCheck: true });

  // Check if desktop (lg breakpoint = 1024px)
  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;

  // UI state - on mobile, collapse sections by default to save space
  const [showAcknowledgment, setShowAcknowledgment] = useState(false);
  const [sessionAcknowledged, setSessionAcknowledged] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<BurstProgress | null>(null);
  const [results, setResults] = useState<BurstTestResults | null>(null);
  const [runFailed, setRunFailed] = useState(false);
  const [loadConfigExpanded, setLoadConfigExpanded] = useState(isDesktop);
  const [resultsTab, setResultsTab] = useState<'summary' | 'details'>(
    'summary'
  );

  // Abort controller ref
  const abortControllerRef = useRef<AbortController | null>(null);

  // Stop sending requests when the user leaves the page
  useAbortOnLeave(abortControllerRef);

  // Validation errors
  const validationError = React.useMemo(() => {
    if (state.url.trim() === '') {
      return null; // URL empty is handled by disabling button
    }
    if (
      state.loadMode.type === 'requests' &&
      state.concurrency > state.loadMode.n
    ) {
      return t('tool.apiBurstTest.error.concurrencyExceedsRequests');
    }
    return null;
  }, [state.url, state.loadMode, state.concurrency, t]);

  // Check if can run
  const canRun = state.url.trim() !== '' && !isRunning && !validationError;

  // Check if method supports body
  const methodSupportsBody = !NO_BODY_METHODS.includes(state.method);

  // Create request executor that uses extension when connected
  const createRequestExecutor = useCallback((): RequestExecutor | undefined => {
    if (extensionStatus !== 'connected') {
      return undefined; // Use default fetch
    }

    // Return extension-based executor
    return async (
      url: string,
      options: RequestInit,
      timeoutMs: number
    ): Promise<Response> => {
      // Convert headers from Record to Array format expected by extension
      const headersArray: Array<{
        key: string;
        value: string;
        enabled: boolean;
      }> = [];
      if (options.headers) {
        const h = options.headers as Record<string, string>;
        Object.entries(h).forEach(([key, value]) => {
          headersArray.push({ key, value, enabled: true });
        });
      }

      // Build request body in RequestBody format
      type RequestBody =
        | { kind: 'none' }
        | { kind: 'text'; text: string }
        | { kind: 'json'; text: string };

      let requestBody: RequestBody = { kind: 'none' };
      if (options.body) {
        const bodyStr = String(options.body);
        // Check if it's JSON
        const contentType =
          headersArray.find((h) => h.key.toLowerCase() === 'content-type')
            ?.value || '';
        if (contentType.includes('application/json')) {
          requestBody = { kind: 'json', text: bodyStr };
        } else {
          requestBody = { kind: 'text', text: bodyStr };
        }
      }

      const responseSpec = await executeRequest({
        id: crypto.randomUUID(),
        method: (options.method || 'GET') as
          | 'GET'
          | 'POST'
          | 'PUT'
          | 'DELETE'
          | 'PATCH'
          | 'HEAD'
          | 'OPTIONS',
        url,
        headers: headersArray,
        body: requestBody,
        options: {
          timeoutMs,
          redirect: 'follow',
          credentials: state.includeCookies ? 'include' : 'omit',
          includeCookies: state.includeCookies,
        },
      }, options.signal ?? undefined);

      // The extension reports failed requests as a response without a status
      if (responseSpec.error) {
        const { code, message } = responseSpec.error;
        throw code === 'TIMEOUT' ? new DOMException(message, 'TimeoutError') : new Error(message);
      }

      // Create a Response-like object from extension response
      // responseSpec.body is { kind: 'text' | 'base64', data: string } or undefined
      let bodyData: BodyInit | null = null;
      if (responseSpec.body && !NULL_BODY_STATUSES.includes(responseSpec.status ?? 200)) {
        if (responseSpec.body.kind === 'base64') {
          // Decode to bytes; a string would be encoded as UTF-8 again
          bodyData = Uint8Array.from(atob(responseSpec.body.data), (c) => c.charCodeAt(0));
        } else {
          bodyData = responseSpec.body.data;
        }
      }

      return new Response(bodyData, {
        status: responseSpec.status,
        statusText: responseSpec.statusText,
        headers: new Headers(responseSpec.headers || {}),
      });
    };
  }, [extensionStatus, executeRequest, state.includeCookies]);

  // Handlers
  const handleUrlChange = useCallback(
    (url: string) => {
      updateState({ url });
    },
    [updateState]
  );

  const handleMethodChange = useCallback(
    (method: BurstHttpMethod) => {
      updateState({ method });
    },
    [updateState]
  );

  const handleParamsChange = useCallback(
    (params: BurstParamItem[]) => {
      updateState({ params });
    },
    [updateState]
  );

  const handleHeadersChange = useCallback(
    (headers: BurstHeaderItem[]) => {
      updateState({ headers });
    },
    [updateState]
  );

  const handleBodyChange = useCallback(
    (body: BurstBody) => {
      updateState({ body });
    },
    [updateState]
  );

  const handleConcurrencyChange = useCallback(
    (concurrency: number) => {
      updateState({ concurrency });
    },
    [updateState]
  );

  const handleLoadModeChange = useCallback(
    (loadMode: LoadMode) => {
      updateState({ loadMode });
    },
    [updateState]
  );

  const handleRateLimitChange = useCallback(
    (rateLimit: RateLimit) => {
      updateState({ rateLimit });
    },
    [updateState]
  );

  const handleTimeoutChange = useCallback(
    (timeoutMs: number) => {
      updateState({ timeoutMs });
    },
    [updateState]
  );

  // Execute test (internal function without acknowledgment check)
  const executeTest = useCallback(async () => {
    // A repeated shortcut can arrive before isRunning is updated
    if (abortControllerRef.current) return;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRunning(true);
    setRunFailed(false);
    setProgress({
      completedRequests: 0,
      totalRequests: state.loadMode.n,
      elapsedMs: 0,
      durationMs: state.loadMode.durationMs,
      currentRps: 0,
      isRunning: true,
      effectiveConcurrency: 0,
    });
    setResults(null);

    try {
      // Get request executor (extension-based if connected, otherwise default fetch)
      const requestExecutor = createRequestExecutor();

      // Run the burst test using the engine
      const testResults = await runBurstTest({
        state,
        abortController: controller,
        requestExecutor,
        onProgress: (progressUpdate) => {
          setProgress(progressUpdate);
        },
      });

      setResults(testResults);
    } catch (error) {
      // The message can quote the URL or a header
      console.error('Burst test failed:', error instanceof Error ? error.name : 'Unknown error');
      setRunFailed(true);
    } finally {
      setIsRunning(false);
      setProgress(null);
      abortControllerRef.current = null;
    }
  }, [state, createRequestExecutor]);

  // Run test (with acknowledgment check)
  const handleRun = useCallback(() => {
    // Check acknowledgment first
    if (!sessionAcknowledged) {
      setShowAcknowledgment(true);
      return;
    }
    executeTest();
  }, [sessionAcknowledged, executeTest]);

  // Stop test
  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  // Reset
  const handleReset = useCallback(() => {
    resetState();
    setResults(null);
    setProgress(null);
    setRunFailed(false);
  }, [resetState]);

  // Acknowledgment confirm
  const handleAcknowledgmentConfirm = useCallback(() => {
    setSessionAcknowledged(true);
    setShowAcknowledgment(false);
    // Execute test directly (no need to check acknowledgment again)
    executeTest();
  }, [executeTest]);

  // Keyboard shortcut: Cmd/Ctrl + Enter to run
  useGlobalKeyDown((e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (canRun) {
        handleRun();
      }
    }
    // Escape to stop
    if (e.key === 'Escape' && isRunning) {
      e.preventDefault();
      handleStop();
    }
  });

  // Warn before closing tab while test is running
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isRunning) {
        e.preventDefault();
        // Modern browsers ignore custom messages, but this triggers the dialog
        e.returnValue =
          'Test is still running. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isRunning]);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="shrink-0 mb-4">
        <ToolHeader
          title={t('tool.apiBurstTest.title')}
          description={t('tool.apiBurstTest.description')}
          onReset={handleReset}
          onShare={handleShare}
          beta
        />
      </div>

      {/* Warning Banner - Always visible */}
      <WarningBanner className="mb-4" />

      {/* Tab Visibility Warning - Only visible when test is running and tab is hidden */}
      <TabVisibilityWarning isRunning={isRunning} className="mb-4" />

      {/* Preflight Warning - Shows when settings trigger CORS preflight */}
      {state.url && !isRunning && (
        <PreflightWarning state={state} className="mb-4" />
      )}

      {/* Run Control Bar with Extension Status */}
      <RunControlBar
        isRunning={isRunning}
        canRun={canRun}
        message={validationError ?? (runFailed ? t('tool.apiBurstTest.error.runFailed') : null)}
        progress={progress}
        loadMode={state.loadMode}
        extensionStatus={extensionStatus}
        includeCookies={state.includeCookies}
        onIncludeCookiesChange={(value) =>
          updateState({ includeCookies: value })
        }
        onRun={handleRun}
        onStop={handleStop}
        onExtensionRetry={checkExtension}
      />

      {/* Main content - 2 column layout */}
      <div className="mt-4 flex flex-col gap-4 lg:h-[max(24rem,45dvh)] lg:flex-row lg:gap-6">
        {/* Left: Request Configuration */}
        <div className="w-full lg:w-1/2 flex flex-col gap-3 lg:gap-4 lg:overflow-y-auto">
          {/* URL and Method */}
          <div
            className={cn(
              'p-4 rounded-xl',
              'bg-white dark:bg-gray-800',
              'border border-gray-200 dark:border-gray-700'
            )}
          >
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
              {t('tool.apiBurstTest.target')}
            </h2>
            <UrlMethodInput
              url={state.url}
              method={state.method}
              onUrlChange={handleUrlChange}
              onMethodChange={handleMethodChange}
              disabled={isRunning}
            />
          </div>

          {/* Load Configuration - Collapsible */}
          <Disclosure
            title={t('tool.apiBurstTest.loadConfig')}
            headingLevel={2}
            isOpen={loadConfigExpanded}
            onToggle={setLoadConfigExpanded}
          >
            <LoadModeForm
              concurrency={state.concurrency}
              useHttp2={state.useHttp2}
              loadMode={state.loadMode}
              rateLimit={state.rateLimit}
              timeoutMs={state.timeoutMs}
              bodyHandling={state.bodyHandling}
              onConcurrencyChange={handleConcurrencyChange}
              onHttp2Change={(enabled) => updateState({ useHttp2: enabled })}
              onLoadModeChange={handleLoadModeChange}
              onRateLimitChange={handleRateLimitChange}
              onTimeoutChange={handleTimeoutChange}
              onBodyHandlingChange={(bodyHandling) =>
                updateState({ bodyHandling })
              }
              disabled={isRunning}
            />
          </Disclosure>

          {/* Parameters - Collapsible */}
          <Disclosure
            title={t('tool.apiBurstTest.params')}
            summary={renderCount(state.params)}
            headingLevel={2}
          >
            <ParamsEditor
              params={params}
              onChange={handleParamsChange}
              disabled={isRunning}
            />
          </Disclosure>

          {/* Headers - Collapsible */}
          <Disclosure
            title={t('tool.apiBurstTest.headers')}
            summary={renderCount(state.headers)}
            headingLevel={2}
          >
            <HeadersEditor
              headers={headers}
              onChange={handleHeadersChange}
              disabled={isRunning}
            />
          </Disclosure>

          {/* Body - Collapsible. Without a body, its content says why. */}
          <Disclosure title={t('tool.apiBurstTest.body.label')} headingLevel={2}>
            <BodyEditor
              body={state.body}
              onChange={handleBodyChange}
              disabled={isRunning}
              methodSupportsBody={methodSupportsBody}
            />
          </Disclosure>
        </div>

        {/* Right: Results */}
        <div className="flex h-96 w-full flex-col gap-3 overflow-y-auto lg:h-auto lg:w-1/2 lg:gap-4">
          {/* Results Section */}
          <div className="rounded-lg border border-line bg-surface lg:flex lg:flex-1 lg:flex-col lg:overflow-hidden">
            <Tabs
              label={t('common.result')}
              tabs={[
                { value: 'summary', label: t('tool.apiBurstTest.results.summary') },
                { value: 'details', label: t('tool.apiBurstTest.results.details') },
              ]}
              value={resultsTab}
              onChange={setResultsTab}
              actions={
                <div className="p-2">
                  <ExportButtons results={results} state={state} />
                </div>
              }
              className="lg:min-h-0 lg:flex-1"
              panelClassName="p-4 lg:flex-1 lg:overflow-y-auto"
            >
              {results ? (
                resultsTab === 'summary' ? (
                  <div className="space-y-4">
                    <SummaryCards results={results} />
                    <div className="grid grid-cols-1 gap-4">
                      <LatencyHistogram buckets={results.histogramBuckets} />
                      <StatusCodeChart statusCodes={results.statusCodes} />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <DetailedSummary results={results} />

                    {/* Network Timing Info */}
                    <NetworkTimingInfo
                      networkTiming={results.networkTiming}
                      toolLatency={results.latency}
                    />

                    {/* Time series graphs */}
                    {results.timeSeries.length > 0 && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <TimeSeriesChart
                          data={results.timeSeries}
                          metric="rps"
                        />
                        <TimeSeriesChart
                          data={results.timeSeries}
                          metric="latency"
                        />
                      </div>
                    )}

                    <LatencyDistribution latency={results.latency} />
                    <ErrorsTable
                      errors={results.errors}
                      totalRequests={results.totalRequests}
                    />
                  </div>
                )
              ) : (
                /* Empty state */
                <div
                  className={cn(
                    'flex items-center justify-center p-8 rounded-xl',
                    'bg-gray-50 dark:bg-gray-800/50',
                    'border border-gray-200 dark:border-gray-700 border-dashed'
                  )}
                >
                  <div className="text-center">
                    <Flame className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">
                      {t('tool.apiBurstTest.emptyState')}
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                      {isMac ? '\u2318\u21B5' : 'Ctrl+Enter'}{' '}
                      {t('tool.apiBurstTest.toRun')}
                    </p>
                  </div>
                </div>
              )}
            </Tabs>
          </div>
        </div>
      </div>

      <GoogleAdsenseBlock />

      {/* Acknowledgment Modal */}
      <AcknowledgmentModal
        isOpen={showAcknowledgment}
        onConfirm={handleAcknowledgmentConfirm}
        onCancel={() => setShowAcknowledgment(false)}
      />

      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const apiBurstTestTool: ToolModule<ApiBurstTestState> = {
  defaultState: DEFAULT_BURST_STATE,
  Component: ApiBurstTestTool,
};

export default apiBurstTestTool;
