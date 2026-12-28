import React from 'react';
import { Download, RefreshCw, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAppInstall, useAppUpdate, useOnline } from '@/hooks/usePWA';
import { useI18n } from '@/hooks/useI18nHooks';
import { useRecentTools } from '@/hooks/useRecentTools';

/** Offer installation only to people who came back for a second tool */
const MIN_TOOLS_BEFORE_INSTALL = 2;

interface PromptCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel: string;
  dismissLabel: string;
  busy?: boolean;
  onAction: () => void;
  onDismiss: () => void;
}

const PromptCard: React.FC<PromptCardProps> = ({
  icon,
  title,
  description,
  actionLabel,
  dismissLabel,
  busy = false,
  onAction,
  onDismiss,
}) => (
  <section
    role="status"
    aria-label={title}
    className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm rounded-lg border border-gray-200 bg-white p-4 shadow-lg md:left-auto md:right-4 md:mx-0 dark:border-gray-700 dark:bg-gray-800"
  >
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 text-blue-600 dark:text-blue-400"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
          {description}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAction}
            disabled={busy}
            className="min-h-11 rounded-md bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          >
            {actionLabel}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            disabled={busy}
            className="min-h-11 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            {dismissLabel}
          </button>
        </div>
      </div>
    </div>
  </section>
);

/** Shows at most one prompt at a time; an update always comes before install. */
export const PWAPrompt: React.FC = () => {
  const { t } = useI18n();
  const update = useAppUpdate();
  const install = useAppInstall();
  const isOnline = useOnline();
  const { recentTools } = useRecentTools();

  React.useEffect(() => {
    if (update.offlineReady) {
      toast.success(t('pwa.appReadyOffline'), { id: 'pwa-offline-ready' });
    }
  }, [update.offlineReady, t]);

  React.useEffect(() => {
    if (!isOnline) {
      toast.info(t('pwa.youAreOffline'), {
        id: 'pwa-offline',
        icon: <WifiOff className="h-4 w-4" />,
      });
    }
  }, [isOnline, t]);

  if (update.status !== 'idle' && !update.dismissed) {
    return (
      <PromptCard
        icon={<RefreshCw className="h-5 w-5" />}
        title={t('pwa.newVersionAvailable')}
        description={t('pwa.newVersionDescription')}
        actionLabel={t(
          update.status === 'applying' ? 'pwa.updating' : 'pwa.updateNow'
        )}
        dismissLabel={t('pwa.later')}
        busy={update.status === 'applying'}
        onAction={update.apply}
        onDismiss={update.dismiss}
      />
    );
  }

  if (
    install.canInstall &&
    !install.dismissed &&
    recentTools.length >= MIN_TOOLS_BEFORE_INSTALL
  ) {
    return (
      <PromptCard
        icon={<Download className="h-5 w-5" />}
        title={t('pwa.installApp')}
        description={t('pwa.installAppDescription')}
        actionLabel={t('pwa.install')}
        dismissLabel={t('pwa.notNow')}
        onAction={install.install}
        onDismiss={install.dismiss}
      />
    );
  }

  return null;
};
