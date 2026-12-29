 
/**
 * API Tester Tool
 *
 * A powerful API testing tool with CORS bypass support via Chrome Extension.
 */

import type {
  ApiTesterState,
  HistoryItem,
  HttpMethod,
  KeyValueItem,
  RequestBody,
} from './types';
import { BODY_SUPPORTED_METHODS } from './types';
import {
  BodyEditor,
  CollapsibleSection,
  HistorySidebar,
  MethodSelector,
  ResponseViewer,
  SendButton,
  UrlInput,
} from './components';
import { Check, Flame, GitCompare, Terminal } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearStoredApiTesterState,
  convertToApiTesterState,
  getStoredApiTesterState,
} from '@/lib/curl/convertToApiTester';
import {
  buildUrlWithParams,
  headersForBody,
  headersWithContentType,
  moveQueryToParams,
  parseUrlParams,
  toCurlCommand,
} from './utils';
import { useApiHistory, useRequestExecutor } from './hooks';

import {
  COMMON_CONTENT_TYPES,
  COMMON_HEADERS,
  createKeyValueItem,
} from '@/lib/http/editableRequest';
import { CorsModal } from '@/components/common/CorsModal';
import { ExtensionStatus } from '@/components/common/ExtensionStatus';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { KeyValueEditor } from '@/components/common/KeyValueEditor';
import { useCorsAllowlist } from '@/hooks/useCorsAllowlist';
import { ResizablePanels } from '@/components/common/ResizablePanels';
import { ShareModal } from '@/components/common/ShareModal';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { Menu } from '@/components/ui/Menu';
import { buildLocalePath } from '@/lib/i18nUtils';
import { copyToClipboard } from '@/lib/clipboard';
import { removeSecrets, type SecretFilter } from '@/lib/secrets';
import { isCurlCommand } from '@/lib/curl/detectCurl';
import { parseCurl } from '@/lib/curl/parseCurl';
import { toast } from 'sonner';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useI18n } from '@/hooks/useI18nHooks';
import { useNavigate } from 'react-router-dom';
import { useShareModal } from '@/hooks/useShareModal';
import { useToolState } from '@/hooks/useToolState';

const DEFAULT_STATE: ApiTesterState = {
  method: 'GET',
  url: '',
  queryParams: [createKeyValueItem()],
  headers: [createKeyValueItem('Content-Type', 'application/json')],
  body: { kind: 'none' },
  timeoutMs: 30000,
  followRedirects: true,
  credentials: 'omit',
  includeCookies: false,
  selectedMode: 'direct',
  activeTab: 'params',
  responseTab: 'body',
};

// The position gives the same ID on every render until an edit stores it
const withId = <T extends { id: string }>(item: T, index: number): T =>
  item.id ? item : { ...item, id: `shared-${index}` };

const withBodyIds = (body: RequestBody): RequestBody => {
  switch (body.kind) {
    case 'urlencoded':
      return { ...body, items: body.items.map(withId) };
    case 'multipart':
      return {
        ...body,
        // Older share links have no type; they only ever contained text
        items: body.items.map((item, index) => ({
          ...withId(item, index),
          type: item.type ?? 'text',
        })),
      };
    default:
      return body;
  }
};

/**
 * Give all rows an ID (share links leave them out). Without them, editing one
 * row would change all rows.
 */
const withRowIds = (state: ApiTesterState): ApiTesterState => ({
  ...state,
  queryParams: state.queryParams.map(withId),
  headers: state.headers.map(withId),
  body: withBodyIds(state.body),
});

const removeBodySecrets = (
  body: RequestBody,
  filter: SecretFilter
): RequestBody => {
  switch (body.kind) {
    case 'text':
    case 'json':
      return { ...body, text: filter.body(body.text) };
    case 'urlencoded':
      return { ...body, items: filter.pairs(body.items, 'body') };
    case 'multipart':
      return {
        ...body,
        items: body.items.map((item) => ({
          ...item,
          textValue: filter.pair(item.key, item.textValue ?? '', 'body'),
        })),
      };
    default:
      return body;
  }
};

const removeSharedSecrets = (shared: Partial<ApiTesterState>) =>
  removeSecrets((filter) => ({
    ...shared,
    url: filter.url(shared.url ?? ''),
    queryParams:
      shared.queryParams && filter.pairs(shared.queryParams, 'parameter'),
    headers: shared.headers && filter.pairs(shared.headers, 'header'),
    body: shared.body && removeBodySecrets(shared.body, filter),
  }));

const ApiTesterTool: React.FC = () => {
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  // Check for stored cURL parse result on mount
  const [initialStateFromCurl] = React.useState<Partial<ApiTesterState> | null>(
    () => {
      const stored = getStoredApiTesterState();
      if (stored) {
        clearStoredApiTesterState();
        return stored;
      }
      return null;
    }
  );

  const {
    state: storedState,
    updateState,
    resetState,
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
  } = useToolState<ApiTesterState>('api-tester', DEFAULT_STATE, {
    // Only include essential fields for API request reproduction
    shareStateFilter: (request) => {
      const { method, url, queryParams, headers, body, includeCookies } =
        moveQueryToParams(request);

      // Filter enabled items only for queryParams and headers
      const enabledQueryParams = queryParams.filter((p) => p.enabled && p.key);
      const enabledHeaders = headers.filter((h) => h.enabled && h.key);

      // Build minimal share state
      const shareState: Record<string, unknown> = {
        method,
        url,
        includeCookies,
      };

      // Only include queryParams if there are enabled items
      if (enabledQueryParams.length > 0) {
        shareState.queryParams = enabledQueryParams.map(
          ({ key, value, enabled }) => ({
            key,
            value,
            enabled,
          })
        );
      }

      // Leave out the default Content-Type. A text body needs it, because it
      // would be sent as text/plain next to other shared headers.
      const nonDefaultHeaders = enabledHeaders.filter(
        (h) =>
          body.kind === 'text' ||
          !(h.key === 'Content-Type' && h.value === 'application/json')
      );
      // An empty list keeps the receiver from adding the default header
      if (nonDefaultHeaders.length > 0 || enabledHeaders.length === 0) {
        shareState.headers = nonDefaultHeaders.map(
          ({ key, value, enabled }) => ({
            key,
            value,
            enabled,
          })
        );
      }

      // Only include body if it's not 'none'
      if (body.kind !== 'none') {
        if (body.kind === 'urlencoded') {
          const enabledItems = body.items.filter((i) => i.enabled && i.key);
          if (enabledItems.length > 0) {
            shareState.body = {
              kind: 'urlencoded',
              items: enabledItems.map(({ key, value, enabled }) => ({
                key,
                value,
                enabled,
              })),
            };
          }
        } else if (body.kind === 'multipart') {
          // For multipart, only include text items (files are too large for URL)
          const textItems = body.items.filter(
            (i) => i.type === 'text' && i.key
          );
          if (textItems.length > 0) {
            shareState.body = {
              kind: 'multipart',
              items: textItems.map(({ key, type, textValue }) => ({
                key,
                type,
                textValue,
              })),
            };
          }
        } else {
          // text or json - include as is
          shareState.body = body;
        }
      }

      return shareState;
    },
    removeSecrets: removeSharedSecrets,
  });
  // Not stored: opening a shared link must not replace the saved request
  const state = React.useMemo(() => withRowIds(storedState), [storedState]);

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.apiTester.title'),
  });

  const {
    response,
    isLoading,
    executeRequest,
    cancelRequest,
    clearResponse,
    extensionStatus,
    checkExtension,
  } = useRequestExecutor();

  const {
    history,
    favorites,
    addHistory,
    removeHistory,
    clearHistory,
    toggleFavorite,
    renameHistory,
  } = useApiHistory();

  const { isAllowed: isCorsAllowed, addOrigins: addCorsOrigins } =
    useCorsAllowlist();

  // UI state
  const [showHistory, setShowHistory] = useState(false);
  const [curlCopied, setCurlCopied] = useState(false);
  const [queryExpanded, setQueryExpanded] = useState(true);
  const [headersExpanded, setHeadersExpanded] = useState(false);
  const [corsModalOpen, setCorsModalOpen] = useState(false);
  const [pendingCorsRetry, setPendingCorsRetry] = useState(false);

  // Apply stored cURL parse result on mount
  useEffect(() => {
    if (initialStateFromCurl) {
      updateState(initialStateFromCurl);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Check if response has CORS error (only for direct/cors mode requests)
  const hasCorsError =
    response?.error?.code === 'CORS_ERROR' && response?.method === 'cors';

  // Show CORS modal when CORS error detected
  // Using a ref-based approach to avoid setState in effect
  const prevHasCorsError = React.useRef(false);
  const sentFromRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    // Only show modal when CORS error transitions from false to true
    if (hasCorsError && !prevHasCorsError.current && !pendingCorsRetry) {
      // Use timeout to avoid setState directly in effect
      const timeoutId = setTimeout(() => {
        // A field loses the focus while it is disabled during the request. The
        // dialog returns the focus to the element that has it now.
        if (document.activeElement === document.body) sentFromRef.current?.focus();
        setCorsModalOpen(true);
      }, 0);
      return () => clearTimeout(timeoutId);
    }
    prevHasCorsError.current = hasCorsError;
  }, [hasCorsError, response?.method, pendingCorsRetry]);

  // Handle URL paste - detect cURL commands
  const handleUrlPaste = useCallback(
    (pastedText: string) => {
      if (isCurlCommand(pastedText)) {
        try {
          const parseResult = parseCurl(pastedText);
          const apiTesterState = convertToApiTesterState(parseResult);

          // Update state with parsed cURL data
          updateState(apiTesterState);

          toast.success(t('tool.apiTester.curlApplied'));
        } catch (error) {
          const message = t('tool.apiTester.curlFailed').replace(
            '{message}',
            () => (error as Error).message
          );
          toast.error(message, {
            action: {
              label: t('tool.apiTester.pasteAsUrl'),
              onClick: () => {
                updateState({ url: pastedText });
                // Parse query params from URL
                const parsedParams = parseUrlParams(pastedText);
                if (parsedParams.length > 0) {
                  updateState({
                    queryParams: [...parsedParams, createKeyValueItem()],
                  });
                }
              },
            },
          });
        }
      } else {
        // Not a cURL command, paste as URL
        updateState({ url: pastedText });
        // Parse query params from URL
        const parsedParams = parseUrlParams(pastedText);
        if (parsedParams.length > 0) {
          updateState({ queryParams: [...parsedParams, createKeyValueItem()] });
        }
      }
    },
    [updateState, t]
  );

  // Handle URL change with query param parsing
  const handleUrlChange = useCallback(
    (url: string) => {
      updateState({ url });
      // Parse query params from URL
      const parsedParams = parseUrlParams(url);
      if (parsedParams.length > 0) {
        updateState({ queryParams: [...parsedParams, createKeyValueItem()] });
      }
    },
    [updateState]
  );

  // Handle query parameter edits, keeping a query in the URL field in step
  const handleQueryParamsChange = useCallback(
    (queryParams: KeyValueItem[]) => {
      updateState({
        queryParams,
        url: state.url.includes('?')
          ? buildUrlWithParams(state.url, queryParams)
          : state.url,
      });
    },
    [state.url, updateState]
  );

  // Handle method change
  const handleMethodChange = useCallback(
    (method: HttpMethod) => {
      updateState({ method });
      // Reset body for methods that don't support it
      if (!BODY_SUPPORTED_METHODS.includes(method)) {
        updateState({ body: { kind: 'none' } });
      }
    },
    [updateState]
  );

  // Execute request with auto mode selection
  const executeWithAutoMode = useCallback(
    async (requestState: ApiTesterState, forceExtension: boolean = false) => {
      const result = await executeRequest({
        ...requestState,
        selectedMode: forceExtension ? 'extension' : 'direct',
      });

      // Add to history
      addHistory(requestState, {
        status: result.status,
        statusText: result.statusText,
        timingMs: result.timingMs,
      });

      return result;
    },
    [executeRequest, addHistory]
  );

  // Handle send request with automatic CORS bypass for allowed origins
  const handleSend = useCallback(async () => {
    if (!state.url.trim()) return;
    sentFromRef.current = document.activeElement as HTMLElement | null;
    setPendingCorsRetry(false);

    // Show the request as it is sent, with the query in the parameter list
    const requestState = moveQueryToParams(state);
    if (requestState.url !== state.url) {
      updateState({
        url: requestState.url,
        queryParams: requestState.queryParams,
      });
    }

    // Check if this origin is in the CORS allowlist
    const shouldUseExtension =
      isCorsAllowed(requestState.url) && extensionStatus === 'connected';

    await executeWithAutoMode(requestState, shouldUseExtension);
  }, [state, executeWithAutoMode, isCorsAllowed, extensionStatus, updateState]);

  // Keyboard shortcuts: Cmd+Enter (Mac) or Ctrl+Enter (Windows) to send,
  // Esc to cancel the running request
  useGlobalKeyDown((e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && state.url.trim()) {
        handleSend();
      }
    } else if (e.key === 'Escape' && isLoading) {
      cancelRequest();
    }
  });

  // Handle retry with extension (from modal)
  const handleRetryWithExtension = useCallback(
    async (rememberChoice: boolean) => {
      setCorsModalOpen(false);
      setPendingCorsRetry(true);

      // Add to allowlist if user wants to remember
      if (rememberChoice && state.url) {
        addCorsOrigins([state.url]);
      }

      clearResponse();
      await executeWithAutoMode(state, true);
    },
    [state, executeWithAutoMode, clearResponse, addCorsOrigins]
  );

  // Handle history item select
  const handleHistorySelect = useCallback(
    (item: HistoryItem) => {
      updateState({
        method: item.request.method,
        url: item.request.url,
        headers:
          item.request.headers.length > 0
            ? item.request.headers
            : [createKeyValueItem('Content-Type', 'application/json')],
        body: item.request.body,
        queryParams:
          parseUrlParams(item.request.url).length > 0
            ? parseUrlParams(item.request.url)
            : [createKeyValueItem()],
      });
      clearResponse();
    },
    [updateState, clearResponse]
  );

  // Copy as cURL
  const handleCopyCurl = useCallback(async () => {
    const curl = toCurlCommand(moveQueryToParams(state));
    const isCopied = await copyToClipboard(
      curl,
      t('common.copiedToClipboard'),
      t('common.unableToCopy')
    );
    if (!isCopied) return;
    setCurlCopied(true);
    setTimeout(() => setCurlCopied(false), 2000);
  }, [state, t]);

  // Tell the user when the receiving tool cannot take over the body
  const reportSent = useCallback(
    (message: string) => {
      if (state.body.kind === 'multipart' && state.body.items.length > 0) {
        toast.warning(message, {
          description: t('tool.apiTester.multipartNotSent'),
        });
      } else {
        toast.success(message);
      }
    },
    [state.body, t]
  );

  // Send to API Burst Test
  const handleSendToBurstTest = useCallback(() => {
    // The receiver appends the parameters to the URL
    const { url, queryParams } = moveQueryToParams(state);

    // Map method to supported burst test methods (GET, POST, PUT, DELETE, HEAD, OPTIONS)
    const supportedMethods = [
      'GET',
      'POST',
      'PUT',
      'DELETE',
      'HEAD',
      'OPTIONS',
    ];
    const method = supportedMethods.includes(state.method)
      ? state.method
      : 'GET';

    // Convert headers to burst test format
    const headers = headersForBody(state.headers, state.body)
      .filter((h) => h.enabled && h.key)
      .map((h) => ({
        id: crypto.randomUUID(),
        key: h.key,
        value: h.value,
        enabled: true,
      }));

    // Convert query params to burst test format
    const params = queryParams
      .filter((p) => p.enabled && p.key)
      .map((p) => ({
        id: crypto.randomUUID(),
        key: p.key,
        value: p.value,
        enabled: true,
      }));

    // Convert body to burst test format
    let bodyMode: 'raw' | 'json' | 'form' = 'raw';
    let bodyText = '';

    if (state.body.kind === 'json') {
      bodyMode = 'json';
      bodyText = state.body.text || '';
    } else if (state.body.kind === 'text') {
      bodyMode = 'raw';
      bodyText = state.body.text || '';
    } else if (state.body.kind === 'urlencoded') {
      bodyMode = 'form';
      bodyText = state.body.items
        .filter((i) => i.enabled && i.key)
        .map(
          (i) => `${encodeURIComponent(i.key)}=${encodeURIComponent(i.value)}`
        )
        .join('&');
    }

    // Build state data for API Burst Test, which uses its defaults for the load
    const burstTestState = {
      tool: 'api-burst-test',
      url,
      method,
      params: params.length > 0 ? params : [],
      headers: headers.length > 0 ? headers : [],
      body: { mode: bodyMode, text: bodyText },
      includeCookies: state.includeCookies,
    };

    navigate(buildLocalePath(locale, '/api-burst-test'), {
      state: burstTestState,
    });
    reportSent(t('tool.apiTester.sentToBurstTest'));
  }, [state, navigate, t, locale, reportSent]);

  // Send to API Diff
  const handleSendToApiDiff = useCallback(
    (targetDomain: 'A' | 'B') => {
      const { url, queryParams } = moveQueryToParams(state);

      // Extract domain and path from URL
      let domain = '';
      let path: string;

      try {
        const urlObj = new URL(url);
        domain = urlObj.origin;
        path = urlObj.pathname;
      } catch {
        // If URL parsing fails, use the whole URL as path
        path = url;
      }

      // Convert query params to key-value pairs format (with new IDs to avoid conflicts)
      const params = queryParams
        .filter((p) => p.enabled && p.key)
        .map((p) => ({ id: crypto.randomUUID(), key: p.key, value: p.value }));

      // Build body string
      let bodyStr = '';
      if (state.body.kind === 'text' || state.body.kind === 'json') {
        bodyStr = state.body.text || '';
      } else if (state.body.kind === 'urlencoded') {
        const enabledItems = state.body.items.filter((i) => i.enabled && i.key);
        bodyStr = enabledItems
          .map(
            (i) => `${encodeURIComponent(i.key)}=${encodeURIComponent(i.value)}`
          )
          .join('&');
      }

      // Convert headers to key-value pairs format (with new IDs to avoid conflicts).
      // API Diff takes a body without a type for JSON.
      const headers = (bodyStr ? headersWithContentType : headersForBody)(
        state.headers,
        state.body
      )
        .filter((h) => h.enabled && h.key)
        .map((h) => ({ id: crypto.randomUUID(), key: h.key, value: h.value }));

      // Build state data for API Diff (matching ApiDiffState structure)
      // Use location.state to pass data directly to useToolState
      const apiDiffState = {
        tool: 'api-diff', // Tool identifier for useToolState validation
        method: state.method,
        path,
        params:
          params.length > 0
            ? params
            : [{ id: crypto.randomUUID(), key: '', value: '' }],
        headers:
          headers.length > 0
            ? headers
            : [{ id: crypto.randomUUID(), key: '', value: '' }],
        body: bodyStr,
        domainA: targetDomain === 'A' ? domain : '',
        domainB: targetDomain === 'B' ? domain : '',
        includeCookies: state.includeCookies, // Pass the current includeCookies setting
        // Response state (not persisted)
        responseA: null,
        responseB: null,
        // UI state
        activeTabA: 'body',
        activeTabB: 'body',
      };

      // Navigate to API Diff with state
      navigate(buildLocalePath(locale, '/api-diff'), { state: apiDiffState });
      reportSent(
        t('tool.apiTester.sentToApiDiff').replace('{domain}', targetDomain)
      );
    },
    [state, navigate, t, locale, reportSent]
  );

  // Count active query params and headers
  const activeQueryCount = state.queryParams.filter(
    (p) => p.key && p.enabled
  ).length;
  const activeHeaderCount = state.headers.filter(
    (h) => h.key && h.enabled
  ).length;
  const supportsBody = BODY_SUPPORTED_METHODS.includes(state.method);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      {/* Header */}
      <div className="shrink-0 pb-3 border-b border-gray-200 dark:border-gray-700">
        <ToolHeader
          title={t('tool.apiTester.title')}
          description={t('tool.apiTester.description')}
          onReset={resetState}
          onShare={handleShare}
        />
      </div>

      {/* Main content - full width */}
      {/* As wide as the page, so that the URL bar can use the page padding without being cut off */}
      <div className="flex shrink-0 flex-col overflow-hidden -mx-4 md:-mx-6 px-4 md:px-6">
        {/* URL bar */}
        <div className="shrink-0 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 -mx-4 md:-mx-6 px-4 md:px-6">
          <div className="flex items-center gap-2">
            <MethodSelector
              value={state.method}
              onChange={handleMethodChange}
              disabled={isLoading}
            />
            <UrlInput
              value={state.url}
              onChange={handleUrlChange}
              onPaste={handleUrlPaste}
              placeholder={t('tool.apiTester.urlPlaceholder')}
              disabled={isLoading}
            />
            <SendButton
              onClick={handleSend}
              onCancel={cancelRequest}
              isLoading={isLoading}
              mode={state.selectedMode}
              disabled={!state.url.trim()}
            />
          </div>

          {/* Extension status, Include Cookies, and Copy as cURL */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 min-w-0">
              <ExtensionStatus
                status={extensionStatus}
                onRetry={checkExtension}
              />

              {/* Include Cookies checkbox - only show when extension is available */}
              {extensionStatus === 'connected' && (
                <CheckboxWithLabel
                  label={t('tool.apiTester.includeCookies')}
                  help={t('tool.apiTester.includeCookiesTooltip')}
                  checked={state.includeCookies}
                  onChange={(includeCookies) => updateState({ includeCookies })}
                  disabled={isLoading}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                icon={curlCopied ? Check : Terminal}
                onClick={handleCopyCurl}
              >
                {curlCopied
                  ? t('common.copied')
                  : t('tool.apiTester.copyAsCurl')}
              </Button>
              <Button
                size="sm"
                icon={Flame}
                onClick={handleSendToBurstTest}
                disabled={!state.url.trim()}
              >
                {t('tool.apiTester.sendToBurstTest')}
              </Button>
              <Menu
                hasText
                size="sm"
                icon={GitCompare}
                label={t('tool.apiTester.sendToApiDiff')}
                disabled={!state.url.trim()}
                items={[
                  {
                    label: t('tool.apiTester.setAsDomainA'),
                    onSelect: () => handleSendToApiDiff('A'),
                  },
                  {
                    label: t('tool.apiTester.setAsDomainB'),
                    onSelect: () => handleSendToApiDiff('B'),
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Request/Response split - Resizable */}
        <ResizablePanels
          leftPanel={
            <div className="flex flex-col overflow-hidden border-r border-gray-200 dark:border-gray-700 h-full">
              <div className="flex-1 overflow-auto">
                {/* Query Parameters Section */}
                <CollapsibleSection
                  title={t('tool.apiTester.queryParams')}
                  count={activeQueryCount}
                  isOpen={queryExpanded}
                  onToggle={() => setQueryExpanded(!queryExpanded)}
                >
                  <KeyValueEditor
                    items={state.queryParams}
                    onChange={handleQueryParamsChange}
                    createItem={createKeyValueItem}
                    keyLabel={t('common.keyValue.parameter')}
                    disabled={isLoading}
                  />
                </CollapsibleSection>

                {/* Headers Section */}
                <CollapsibleSection
                  title={t('tool.apiTester.headers')}
                  count={activeHeaderCount}
                  isOpen={headersExpanded}
                  onToggle={() => setHeadersExpanded(!headersExpanded)}
                >
                  <KeyValueEditor
                    items={state.headers}
                    onChange={(headers) => updateState({ headers })}
                    createItem={createKeyValueItem}
                    keyLabel={t('common.keyValue.header')}
                    keySuggestions={COMMON_HEADERS}
                    valueSuggestions={COMMON_CONTENT_TYPES}
                    disabled={isLoading}
                  />
                </CollapsibleSection>

                {/* Body Section - only for methods that support it */}
                {supportsBody && (
                  <div className="border-b border-gray-200 dark:border-gray-700 p-4">
                    <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                      {t('tool.apiTester.requestBody')}
                    </h2>
                    <BodyEditor
                      body={state.body}
                      onChange={(body) => updateState({ body })}
                      disabled={isLoading}
                    />
                  </div>
                )}
              </div>
            </div>
          }
          rightPanel={
            <div className="flex h-96 flex-col overflow-x-hidden overflow-y-auto bg-white dark:bg-gray-900 lg:h-full">
              <ResponseViewer response={response} isLoading={isLoading} />
            </div>
          }
          initialLeftWidth={50}
          minLeftWidth={25}
          maxLeftWidth={75}
          storageKey="api-tester:ui:request-response-split"
          // A height of its own, so that a long response scrolls and the ad below stays
          className="lg:h-[max(26rem,52dvh)] lg:flex-none"
        />
      </div>

      <GoogleAdsenseBlock />

      {/* History sidebar - Overlay */}
      <HistorySidebar
        history={history}
        favorites={favorites}
        onSelect={handleHistorySelect}
        onToggleFavorite={toggleFavorite}
        onDelete={removeHistory}
        onClear={clearHistory}
        onRename={renameHistory}
        isOpen={showHistory}
        onToggle={() => setShowHistory(!showHistory)}
      />

      {/* CORS Error Modal */}
      <CorsModal
        isOpen={corsModalOpen}
        onClose={() => setCorsModalOpen(false)}
        onRetryWithExtension={handleRetryWithExtension}
        extensionStatus={extensionStatus}
        targetUrl={state.url}
      />

      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const apiTesterTool: ToolModule<ApiTesterState> = {
  defaultState: DEFAULT_STATE,
  Component: ApiTesterTool,
};

export default apiTesterTool;
