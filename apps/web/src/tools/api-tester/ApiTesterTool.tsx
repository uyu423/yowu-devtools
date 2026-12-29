import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitCompare, Send } from 'lucide-react';
import { toast } from 'sonner';
import { AllowedOrigins } from '@/components/common/AllowedOrigins';
import { CorsModal } from '@/components/common/CorsModal';
import { ExtensionStatus } from '@/components/common/ExtensionStatus';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { RequestBar } from '@/components/common/RequestBar';
import { ResizablePanels } from '@/components/common/ResizablePanels';
import { RunButton } from '@/components/common/RunButton';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { CopyButton } from '@/components/ui/CopyButton';
import { Menu } from '@/components/ui/Menu';
import { useCorsAllowlist } from '@/hooks/useCorsAllowlist';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useI18n } from '@/hooks/useI18nHooks';
import { useToolSetup } from '@/hooks/useToolSetup';
import {
  clearStoredApiTesterState,
  convertToApiTesterState,
  getStoredApiTesterState,
} from '@/lib/curl/convertToApiTester';
import { describeCurlWarning } from '@/lib/curl/describeCurlWarning';
import { isCurlCommand } from '@/lib/curl/detectCurl';
import { parseCurl } from '@/lib/curl/parseCurl';
import type { CurlParseResult } from '@/lib/curl/types';
import { FAILURE_CODES } from '@/lib/http';
import {
  canHaveBody,
  createKeyValueItem,
  HTTP_METHODS,
} from '@/lib/http/editableRequest';
import { buildLocalePath } from '@/lib/i18nUtils';
import { HistorySidebar } from './components/HistorySidebar';
import { RequestPanel } from './components/RequestPanel';
import { ResponseViewer } from './components/ResponseViewer';
import { toApiDiffState, toBurstTestState } from './handoff';
import { useApiHistory } from './hooks/useApiHistory';
import { useRequestExecutor } from './hooks/useRequestExecutor';
import { DEFAULT_STATE, TOOL_OPTIONS, withRowIds } from './state';
import type { ApiTesterState, HistoryItem } from './types';
import { moveQueryToParams, parseUrlParams, toCurlCommand } from './utils';

/** A typed or pasted URL, with the query it contains in the list of parameters */
const readUrl = (url: string): Partial<ApiTesterState> => {
  const params = parseUrlParams(url);
  return params.length > 0
    ? { url, queryParams: [...params, createKeyValueItem()] }
    : { url };
};

const readHistoryItem = ({ request }: HistoryItem): Partial<ApiTesterState> => {
  const params = parseUrlParams(request.url);
  return {
    method: request.method,
    url: request.url,
    headers: request.headers.length > 0 ? request.headers : DEFAULT_STATE.headers,
    body: request.body,
    queryParams: params.length > 0 ? params : [createKeyValueItem()],
  };
};

/** Form fields of a command that have a file. A page cannot read it from the path. */
const getFileFields = ({ request }: CurlParseResult): string[] =>
  (request.body?.multipartItems ?? [])
    .filter((item) => item.kind === 'file')
    .map((item) => item.key);

export function ApiTesterTool() {
  const { locale } = useI18n();
  const navigate = useNavigate();
  const {
    state: storedState,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup('api-tester', 'apiTester', DEFAULT_STATE, TOOL_OPTIONS);
  // Not stored: opening a shared link must not replace the saved request
  const state = useMemo(() => withRowIds(storedState), [storedState]);

  const {
    response,
    isLoading,
    executeRequest,
    cancelRequest,
    clearResponse,
    extensionStatus,
    checkExtension,
  } = useRequestExecutor();
  const history = useApiHistory();
  const allowlist = useCorsAllowlist();

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCorsModalOpen, setIsCorsModalOpen] = useState(false);
  /** The user tried to send without a URL */
  const [needsUrl, setNeedsUrl] = useState(false);
  const urlRef = useRef<HTMLInputElement>(null);
  const sentFromRef = useRef<HTMLElement | null>(null);
  const hasUrl = state.url.trim() !== '';

  // Take over what the cURL parser has left for this page, once
  useEffect(() => {
    const request = getStoredApiTesterState();
    if (!request) return;
    clearStoredApiTesterState();
    updateState(request);
  }, [updateState]);

  // A field loses the focus while it is disabled during the request. In a layout
  // effect, so that a dialog opened by the answer knows where to return it.
  useLayoutEffect(() => {
    if (isLoading) return;
    if (document.activeElement === document.body) sentFromRef.current?.focus();
    sentFromRef.current = null;
  }, [isLoading]);

  const execute = async (
    request: ApiTesterState,
    selectedMode: ApiTesterState['selectedMode']
  ) => {
    sentFromRef.current = document.activeElement as HTMLElement | null;
    const result = await executeRequest({ ...request, selectedMode });
    history.addHistory(request, {
      status: result.status,
      statusText: result.statusText,
      timingMs: result.timingMs,
    });
    if (
      selectedMode === 'direct' &&
      result.error?.code === FAILURE_CODES.CORS_ERROR
    ) {
      setIsCorsModalOpen(true);
    }
  };

  const send = () => {
    setNeedsUrl(!hasUrl);
    if (!hasUrl) {
      urlRef.current?.focus();
      return;
    }
    // Show the request as it is sent, with the query in the parameter list
    const request = moveQueryToParams(state);
    if (request.url !== state.url) {
      updateState({ url: request.url, queryParams: request.queryParams });
    }
    const usesExtension =
      extensionStatus === 'connected' && allowlist.isAllowed(request.url);
    execute(request, usesExtension ? 'extension' : 'direct');
  };

  const retryWithExtension = (isRemembered: boolean) => {
    setIsCorsModalOpen(false);
    if (isRemembered) allowlist.addOrigins([state.url]);
    execute(state, 'extension');
  };

  useGlobalKeyDown((event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isLoading) send();
    } else if (event.key === 'Escape' && isLoading) {
      cancelRequest();
    }
  });

  const pasteCurl = (command: string) => {
    try {
      const result = parseCurl(command);
      const { method, url, queryParams, headers, body, followRedirects } = state;
      updateState(convertToApiTesterState(result));

      const notes = result.warnings.map((warning) =>
        describeCurlWarning(warning, t)
      );
      const files = getFileFields(result);
      if (files.length > 0) {
        notes.push(
          t('tool.apiTester.curlFilesLeftOut').replace('{names}', () =>
            files.join(', ')
          )
        );
      }
      const show = notes.length > 0 ? toast.warning : toast.success;
      show(t('tool.apiTester.curlApplied'), {
        description:
          notes.length > 0 ? (
            <ul className="space-y-1 [overflow-wrap:anywhere]">
              {notes.map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
          ) : undefined,
        // There is more to read, and the form can be brought back only here
        duration: notes.length > 0 ? 15_000 : 8000,
        action: {
          label: t('common.undo'),
          onClick: () =>
            updateState({
              method,
              url,
              queryParams,
              headers,
              body,
              followRedirects,
            }),
        },
      });
    } catch (error) {
      toast.error(
        t('tool.apiTester.curlFailed').replace(
          '{message}',
          () => (error as Error).message
        ),
        {
          action: {
            label: t('tool.apiTester.pasteAsUrl'),
            onClick: () => updateState(readUrl(command)),
          },
        }
      );
    }
  };

  const openHistoryItem = (item: HistoryItem) => {
    updateState(readHistoryItem(item));
    clearResponse();
  };

  const openInTool = (path: string, handoff: object, message: string) => {
    navigate(buildLocalePath(locale, path), { state: handoff });
    // The other tools cannot take over this kind of body
    if (state.body.kind === 'multipart' && state.body.items.length > 0) {
      toast.warning(message, {
        description: t('tool.apiTester.multipartNotSent'),
      });
    } else {
      toast.success(message);
    }
  };
  const openInApiDiff = (side: 'A' | 'B') =>
    openInTool(
      '/api-diff',
      toApiDiffState(state, side),
      t('tool.apiTester.sentToApiDiff').replace('{domain}', side)
    );

  return (
    <div className="flex min-h-full max-w-[90rem] mx-auto flex-col p-4 md:p-6">
      <ToolHeader
        title={t('tool.apiTester.title')}
        description={t('tool.apiTester.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-3">
        <RequestBar
          methods={HTTP_METHODS}
          method={state.method}
          onMethodChange={(method) =>
            updateState(
              canHaveBody(method) ? { method } : { method, body: { kind: 'none' } }
            )
          }
          inputRef={urlRef}
          value={state.url}
          onChange={(url) => updateState(readUrl(url))}
          onPaste={(text) =>
            isCurlCommand(text) ? pasteCurl(text) : updateState(readUrl(text))
          }
          onSubmit={send}
          placeholder={t('tool.apiTester.urlPlaceholder')}
          error={
            needsUrl && !hasUrl ? t('common.request.urlMissing') : undefined
          }
          disabled={isLoading}
          action={
            <RunButton
              label={t('tool.apiTester.send')}
              icon={Send}
              isRunning={isLoading}
              onRun={send}
              onStop={cancelRequest}
            />
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ExtensionStatus
              status={extensionStatus}
              onRetry={checkExtension}
            />
            <AllowedOrigins allowlist={allowlist} />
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
            <CopyButton
              hasText
              size="sm"
              label={t('tool.apiTester.copyAsCurl')}
              value={toCurlCommand(moveQueryToParams(state))}
            />
            <Button
              size="sm"
              onClick={() =>
                openInTool(
                  '/api-burst-test',
                  toBurstTestState(state),
                  t('tool.apiTester.sentToBurstTest')
                )
              }
              disabled={!hasUrl}
            >
              {t('tool.apiTester.sendToBurstTest')}
            </Button>
            <Menu
              hasText
              size="sm"
              icon={GitCompare}
              label={t('tool.apiTester.sendToApiDiff')}
              disabled={!hasUrl}
              items={[
                {
                  label: t('tool.apiTester.setAsDomainA'),
                  onSelect: () => openInApiDiff('A'),
                },
                {
                  label: t('tool.apiTester.setAsDomainB'),
                  onSelect: () => openInApiDiff('B'),
                },
              ]}
            />
          </div>
        </div>

        {/* Side by side both have one height, so that the ad below stays */}
        <ResizablePanels
          minLeftWidth={25}
          maxLeftWidth={75}
          storageKey="api-tester:ui:request-response-split"
          className="flex-none xl:h-[max(26rem,52dvh)]"
          leftPanel={
            <RequestPanel
              state={state}
              onChange={updateState}
              disabled={isLoading}
            />
          }
          rightPanel={
            <div className="h-96 xl:h-full">
              <ResponseViewer response={response} isLoading={isLoading} />
            </div>
          }
        />
      </div>

      <GoogleAdsenseBlock />

      <HistorySidebar
        history={history.history}
        favorites={history.favorites}
        onSelect={openHistoryItem}
        onToggleFavorite={history.toggleFavorite}
        onDelete={history.removeHistory}
        onClear={history.clearHistory}
        onRename={history.renameHistory}
        isOpen={isHistoryOpen}
        onToggle={() => setIsHistoryOpen(!isHistoryOpen)}
      />

      {isCorsModalOpen && (
        <CorsModal
          isOpen
          onClose={() => setIsCorsModalOpen(false)}
          onRetryWithExtension={retryWithExtension}
          extensionStatus={extensionStatus}
          targetUrls={[state.url]}
        />
      )}
    </div>
  );
}
