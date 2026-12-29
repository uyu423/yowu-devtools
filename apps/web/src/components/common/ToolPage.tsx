import { useEffect, useState, useSyncExternalStore } from 'react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { useI18n } from '@/hooks/useI18nHooks';
import { toolLoader } from '@/lib/toolLoader';
import { cn } from '@/lib/utils';
import { getToolI18nKey } from '@/tools';
import type { ToolDefinition } from '@/tools/types';

const BUTTON =
  'min-h-11 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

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
        <div role="alert" className="text-gray-700 dark:text-gray-300">
          <p className="font-medium">{t('common.toolLoadFailed')}</p>
          <p className="mt-1 text-sm">{t('common.toolLoadFailedHint')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAttempt(attempt + 1)}
              className={cn(BUTTON, 'bg-blue-600 text-white hover:bg-blue-700')}
            >
              {t('common.tryAgain')}
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={cn(
                BUTTON,
                'border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700'
              )}
            >
              {t('common.reloadPage')}
            </button>
          </div>
        </div>
      ) : (
        <p
          role="status"
          className="appear-late text-sm text-gray-500 dark:text-gray-400"
        >
          {t('common.loading')}
        </p>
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
