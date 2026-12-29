import { useEffect, useState, useSyncExternalStore } from 'react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useI18n } from '@/hooks/useI18nHooks';
import { toolLoader } from '@/lib/toolLoader';
import { cn } from '@/lib/utils';
import { getToolI18nKey } from '@/tools';
import type { ToolDefinition } from '@/tools/types';

/**
 * Fills the page while the tool is loading, with the heading where the tool
 * will show it. Nothing the user entered is on this page, so it may be reloaded.
 */
function ToolLoading({ tool }: { tool: ToolDefinition }) {
  const { t } = useI18n();
  const [attempt, setAttempt] = useState(1);
  const [failedAttempt, setFailedAttempt] = useState(0);

  useEffect(() => {
    let isOpen = true;
    toolLoader.load(tool.id).catch(async () => {
      const isReloading = await toolLoader.recover(tool.id, () => isOpen);
      if (isOpen && !isReloading) setFailedAttempt(attempt);
    });
    return () => {
      isOpen = false;
    };
  }, [tool.id, attempt]);

  const i18nKey = `tool.${getToolI18nKey(tool)}`;
  const hasFailed = failedAttempt === attempt;
  return (
    <div
      className={cn('flex flex-col min-h-full p-4 md:p-6', tool.width)}
      aria-busy={!hasFailed}
    >
      <ToolHeader
        title={t(`${i18nKey}.title`)}
        description={t(`${i18nKey}.description`)}
        beta={tool.beta}
        isLoading
      />
      {hasFailed ? (
        <>
          <ErrorBanner
            message={t('common.toolLoadFailed')}
            details={t('common.toolLoadFailedHint')}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setAttempt(attempt + 1)}>
              {t('common.tryAgain')}
            </Button>
            <Button onClick={() => window.location.reload()}>
              {t('common.reloadPage')}
            </Button>
          </div>
        </>
      ) : (
        <Spinner className="justify-start" />
      )}
    </div>
  );
}

/** A tool, loaded when it is opened for the first time */
export function ToolPage({ tool }: { tool: ToolDefinition }) {
  const loaded = useSyncExternalStore(toolLoader.subscribe, () =>
    toolLoader.get(tool.id)
  );
  return loaded ? (
    <loaded.Component />
  ) : (
    <ToolLoading key={tool.id} tool={tool} />
  );
}
