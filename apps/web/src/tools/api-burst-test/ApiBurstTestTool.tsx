import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Play } from 'lucide-react';
import { ExtensionStatus } from '@/components/common/ExtensionStatus';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { RequestBar } from '@/components/common/RequestBar';
import { RunButton } from '@/components/common/RunButton';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { CopyButton } from '@/components/ui/CopyButton';
import { useAbortOnLeave } from '@/hooks/useAbortOnLeave';
import { useExtension } from '@/hooks/useExtension';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useToolSetup } from '@/hooks/useToolSetup';
import { AcknowledgmentModal } from './components/AcknowledgmentModal';
import { ResultPanel, type Run } from './components/ResultPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { TabVisibilityWarning } from './components/TabVisibilityWarning';
import { WarningBanner } from './components/WarningBanner';
import { runBurstTest } from './core/engine';
import { createExtensionExecutor } from './core/extensionExecutor';
import { toHeyCommand } from './heyCommand';
import { isBodyTooLarge, isWebAddress, METHODS } from './request';
import { DEFAULT_STATE, TOOL_OPTIONS, withRowIds } from './state';
import type { ApiBurstTestState } from './types';

/** The settings take a whole screen of a phone, so they are closed there at first */
const hasRoomForSettings = () => window.innerWidth >= 1024;

const toStartOfRun = ({ loadMode }: ApiBurstTestState): Run => ({
  status: 'running',
  mode: loadMode.type,
  progress: {
    completedRequests: 0,
    totalRequests: loadMode.n,
    elapsedMs: 0,
    durationMs: loadMode.durationMs,
    currentRps: 0,
    isRunning: true,
    effectiveConcurrency: 0,
  },
});

export function ApiBurstTestTool() {
  const {
    state: storedState,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup(
    'api-burst-test',
    'apiBurstTest',
    DEFAULT_STATE,
    TOOL_OPTIONS
  );
  // Not stored: opening a shared link must not replace the saved request
  const state = useMemo(() => withRowIds(storedState), [storedState]);
  const heyCommand = useMemo(
    () => (state.url.trim() ? toHeyCommand(state) : ''),
    [state]
  );
  const extension = useExtension({ autoCheck: true });
  const isConnected = extension.status === 'connected';

  const [run, setRun] = useState<Run>({ status: 'idle' });
  const [isLoadOpen, setIsLoadOpen] = useState(hasRoomForSettings);
  const [isAsking, setIsAsking] = useState(false);
  /** Asked again on every visit: do not save it */
  const [hasPermission, setHasPermission] = useState(false);
  /** The user tried to run a test without a usable URL */
  const [isUrlChecked, setIsUrlChecked] = useState(false);
  const [isBodyOpen, setIsBodyOpen] = useState(false);
  const urlRef = useRef<HTMLInputElement>(null);
  const concurrencyRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const startedFromRef = useRef<HTMLElement | null>(null);
  /** Of the running test */
  const controllerRef = useRef<AbortController | null>(null);
  useAbortOnLeave(controllerRef);

  const isRunning = run.status === 'running';
  const hasValidUrl = isWebAddress(state.url);
  const hasTooManyWorkers =
    state.loadMode.type === 'requests' && state.concurrency > state.loadMode.n;
  const hasTooLargeBody = useMemo(() => isBodyTooLarge(state), [state]);

  // A field loses the focus while it is disabled during the test
  useLayoutEffect(() => {
    if (isRunning) return;
    if (document.activeElement === document.body) {
      startedFromRef.current?.focus();
    }
    startedFromRef.current = null;
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const askBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', askBeforeLeaving);
    return () => window.removeEventListener('beforeunload', askBeforeLeaving);
  }, [isRunning]);

  const execute = async () => {
    // A repeated shortcut can arrive before the next render
    if (controllerRef.current) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    // After a reset, the rest of the test must not come back
    const show = (next: Run) => {
      if (controllerRef.current === controller) setRun(next);
    };

    setRun(toStartOfRun(state));
    try {
      const results = await runBurstTest({
        state,
        abortController: controller,
        requestExecutor: isConnected
          ? createExtensionExecutor(
              extension.executeRequest,
              state.includeCookies
            )
          : undefined,
        onProgress: (progress) =>
          show({ status: 'running', mode: state.loadMode.type, progress }),
      });
      show({ status: 'done', results });
    } catch (error) {
      // The message can quote the URL or a header
      console.error(
        'Burst test failed:',
        error instanceof Error ? error.name : 'Unknown error'
      );
      show({ status: 'failed' });
    }
    if (controllerRef.current === controller) controllerRef.current = null;
  };

  const start = () => {
    startedFromRef.current = document.activeElement as HTMLElement | null;
    setIsUrlChecked(!hasValidUrl);
    if (!hasValidUrl) {
      urlRef.current?.focus();
    } else if (hasTooManyWorkers) {
      // The field shows the reason
      flushSync(() => setIsLoadOpen(true));
      concurrencyRef.current?.focus();
    } else if (hasTooLargeBody) {
      flushSync(() => setIsBodyOpen(true));
      bodyRef.current?.focus();
    } else if (hasPermission) {
      execute();
    } else {
      setIsAsking(true);
    }
  };

  const stop = () => controllerRef.current?.abort();

  const confirmPermission = () => {
    setHasPermission(true);
    setIsAsking(false);
    execute();
  };

  const reset = () => {
    stop();
    controllerRef.current = null;
    setRun({ status: 'idle' });
    setIsUrlChecked(false);
    resetState();
  };

  useGlobalKeyDown((event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isRunning) start();
    } else if (event.key === 'Escape' && isRunning) {
      event.preventDefault();
      stop();
    }
  });

  return (
    <div className="mx-auto flex min-h-full max-w-[90rem] flex-col p-4 md:p-6">
      <ToolHeader
        title={t('tool.apiBurstTest.title')}
        description={t('tool.apiBurstTest.description')}
        onReset={reset}
        onShare={handleShare}
        beta
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-3">
        <WarningBanner />
        <TabVisibilityWarning isRunning={isRunning} />

        <RequestBar
          methods={METHODS}
          method={state.method}
          onMethodChange={(method) => updateState({ method })}
          inputRef={urlRef}
          value={state.url}
          onChange={(url) => updateState({ url })}
          placeholder={t('tool.apiBurstTest.urlPlaceholder')}
          error={
            isUrlChecked && !hasValidUrl
              ? t(
                  state.url.trim()
                    ? 'common.request.urlInvalid'
                    : 'common.request.urlMissing'
                )
              : undefined
          }
          disabled={isRunning}
          action={
            <RunButton
              label={t('tool.apiBurstTest.run')}
              icon={Play}
              isRunning={isRunning}
              onRun={start}
              onStop={stop}
            />
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ExtensionStatus
              status={extension.status}
              onRetry={extension.checkConnection}
            />
            {isConnected && (
              <CheckboxWithLabel
                label={t('tool.apiBurstTest.includeCookies')}
                help={t('tool.apiBurstTest.includeCookiesTooltip')}
                checked={state.includeCookies}
                onChange={(includeCookies) => updateState({ includeCookies })}
                disabled={isRunning}
              />
            )}
          </div>
          <CopyButton
            hasText
            size="sm"
            label={t('tool.apiBurstTest.export.copyHeyCommand')}
            value={heyCommand}
          />
        </div>

        {/* Side by side both have one height, so that the ad below stays */}
        <div className="grid gap-4 xl:h-[max(26rem,52dvh)] xl:grid-cols-2">
          <div className="min-w-0 xl:min-h-0">
            <SettingsPanel
              state={state}
              onChange={updateState}
              isLoadOpen={isLoadOpen}
              onLoadToggle={setIsLoadOpen}
              concurrencyError={
                hasTooManyWorkers
                  ? t('tool.apiBurstTest.error.concurrencyExceedsRequests')
                  : undefined
              }
              concurrencyRef={concurrencyRef}
              isBodyOpen={isBodyOpen}
              onBodyToggle={setIsBodyOpen}
              bodyError={
                hasTooLargeBody
                  ? t('tool.apiBurstTest.error.bodyTooLarge')
                  : undefined
              }
              bodyRef={bodyRef}
              disabled={isRunning}
            />
          </div>
          <div className="h-[28rem] min-w-0 xl:h-full xl:min-h-0">
            <ResultPanel run={run} />
          </div>
        </div>
      </div>

      <GoogleAdsenseBlock />

      {isAsking && (
        <AcknowledgmentModal
          onConfirm={confirmPermission}
          onCancel={() => setIsAsking(false)}
        />
      )}
    </div>
  );
}
