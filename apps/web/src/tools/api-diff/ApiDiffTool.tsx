import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { AllowedOrigins } from '@/components/common/AllowedOrigins';
import { CorsModal } from '@/components/common/CorsModal';
import { ExtensionStatus } from '@/components/common/ExtensionStatus';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { useCorsAllowlist } from '@/hooks/useCorsAllowlist';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useToolSetup } from '@/hooks/useToolSetup';
import { ComparisonPanel } from './components/ComparisonPanel';
import { HistorySidebar } from './components/HistorySidebar';
import { RequestForm } from './components/RequestForm';
import { SidePanel } from './components/SidePanel';
import { useApiDiffExecutor } from './hooks/useApiDiffExecutor';
import { useComparison } from './hooks/useComparison';
import { useHistory } from './hooks/useHistory';
import { createPair, DEFAULT_STATE, TOOL_OPTIONS } from './state';
import type { HistoryItem } from './types';
import { generateCurl } from './utils/curl';
import { moveQueryToParams } from './utils/url';

export function ApiDiffTool() {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup('api-diff', 'apiDiff', DEFAULT_STATE, TOOL_OPTIONS);
  const {
    responses,
    isLoading,
    executeRequests,
    cancelRequests,
    clearResponses,
    extensionStatus,
    checkExtension,
  } = useApiDiffExecutor();
  const comparisonState = useComparison(responses);
  const history = useHistory();
  const allowlist = useCorsAllowlist();

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  /** Domains whose requests the browser has blocked in the last run */
  const [blockedDomains, setBlockedDomains] = useState<string[]>([]);
  const [showsMissing, setShowsMissing] = useState(false);
  const domainARef = useRef<HTMLInputElement>(null);
  const domainBRef = useRef<HTMLInputElement>(null);
  const pathRef = useRef<HTMLInputElement>(null);

  /** `retriedDomains` go through the extension, whether they are remembered or not */
  const run = async (retriedDomains: string[] = []) => {
    const missing = [
      { value: state.domainA, ref: domainARef },
      { value: state.domainB, ref: domainBRef },
      { value: state.path, ref: pathRef },
    ].find(({ value }) => !value.trim());
    setShowsMissing(missing !== undefined);
    if (missing) {
      missing.ref.current?.focus();
      return;
    }

    // Show the request as it is sent, with the query in the parameter list
    const request = moveQueryToParams(state);
    if (request !== state) {
      updateState({ path: request.path, params: request.params });
    }

    const result = await executeRequests(
      request,
      (domain) =>
        extensionStatus === 'connected' &&
        (retriedDomains.includes(domain) || allowlist.isAllowed(domain))
    );
    if (!result) return;
    history.addItem(request);
    setBlockedDomains(
      [
        { domain: request.domainA, response: result.responseA },
        { domain: request.domainB, response: result.responseB },
      ]
        .filter(
          ({ response }) =>
            response.error?.code === 'CORS_ERROR' &&
            response.method === 'direct'
        )
        .map(({ domain }) => domain)
    );
  };

  const retryWithExtension = (isRemembered: boolean) => {
    setBlockedDomains([]);
    if (isRemembered) allowlist.addOrigins(blockedDomains);
    run(blockedDomains);
  };

  const reset = () => {
    clearResponses();
    setShowsMissing(false);
    resetState();
  };

  const openHistoryItem = (item: HistoryItem) => {
    const request = history.loadItem(item);
    if (!request) return;
    clearResponses();
    updateState({
      ...request,
      params: request.params?.length ? request.params : [createPair()],
      headers: request.headers?.length ? request.headers : [createPair()],
    });
    toast.success(t('tool.apiDiff.history.loaded'));
  };

  useGlobalKeyDown((event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isLoading) run();
    } else if (event.key === 'Escape' && isLoading) {
      event.preventDefault();
      cancelRequests();
    }
  });

  const { comparison, isComparing } = comparisonState;

  return (
    <div className="mx-auto flex min-h-full max-w-[90rem] flex-col p-4 md:p-6">
      <ToolHeader
        title={t('tool.apiDiff.title')}
        description={t('tool.apiDiff.description')}
        onReset={reset}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <RequestForm
          state={state}
          onChange={updateState}
          showsMissing={showsMissing}
          isRunning={isLoading}
          onRun={() => run()}
          onStop={cancelRequests}
          domainARef={domainARef}
          domainBRef={domainBRef}
          pathRef={pathRef}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ExtensionStatus status={extensionStatus} onRetry={checkExtension} />
            <AllowedOrigins allowlist={allowlist} />
            {extensionStatus === 'connected' && (
              <CheckboxWithLabel
                label={t('tool.apiDiff.includeCookies')}
                help={t('tool.apiDiff.includeCookiesTooltip')}
                checked={state.includeCookies}
                onChange={(includeCookies) => updateState({ includeCookies })}
                disabled={isLoading}
              />
            )}
          </div>
        </RequestForm>

        <ComparisonPanel
          responses={responses}
          isLoading={isLoading}
          {...comparisonState}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <SidePanel
            side="A"
            domain={state.domainA}
            curl={state.domainA && generateCurl(state.domainA, state)}
            response={responses?.responseA ?? null}
            formatted={comparison?.bodyA}
            isLoading={isLoading || isComparing}
            activeTab={state.activeTabA}
            onTabChange={(activeTabA) => updateState({ activeTabA })}
          />
          <SidePanel
            side="B"
            domain={state.domainB}
            curl={state.domainB && generateCurl(state.domainB, state)}
            response={responses?.responseB ?? null}
            formatted={comparison?.bodyB}
            isLoading={isLoading || isComparing}
            activeTab={state.activeTabB}
            onTabChange={(activeTabB) => updateState({ activeTabB })}
          />
        </div>
      </div>

      <GoogleAdsenseBlock />

      <HistorySidebar
        items={history.items}
        onSelect={openHistoryItem}
        onDelete={history.deleteItem}
        onClearAll={history.clearAll}
        isOpen={isHistoryOpen}
        onToggle={() => setIsHistoryOpen(!isHistoryOpen)}
      />

      {blockedDomains.length > 0 && (
        <CorsModal
          isOpen
          onClose={() => setBlockedDomains([])}
          onRetryWithExtension={retryWithExtension}
          extensionStatus={extensionStatus}
          targetUrls={blockedDomains}
        />
      )}
    </div>
  );
}
