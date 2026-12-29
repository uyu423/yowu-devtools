import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAppUpdate, useOnline } from '@/hooks/usePWA';
import { useI18n } from '@/hooks/useI18nHooks';

/**
 * Tells about a new version and about the connection. The offer to install the
 * app is part of the page: InstallPrompt.
 */
export const PWAPrompt: React.FC = () => {
  const { t } = useI18n();
  const update = useAppUpdate();
  const isOnline = useOnline();

  // Each message appears once for its event, not again in another language
  const showOfflineReady = React.useEffectEvent(() =>
    toast.success(t('pwa.appReadyOffline'), { id: 'pwa-offline-ready' })
  );
  React.useEffect(() => {
    if (update.offlineReady) showOfflineReady();
  }, [update.offlineReady]);

  const showOffline = React.useEffectEvent(() =>
    toast.info(t('pwa.youAreOffline'), {
      id: 'pwa-offline',
      icon: <WifiOff className="h-4 w-4" />,
    })
  );
  React.useEffect(() => {
    if (!isOnline) showOffline();
  }, [isOnline]);

  if (update.status === 'idle' || update.dismissed) return null;

  const isApplying = update.status === 'applying';
  return (
    <section
      role="status"
      aria-label={t('pwa.newVersionAvailable')}
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm rounded-lg border border-line bg-surface p-4 shadow-lg md:right-4 md:left-auto md:mx-0"
    >
      <div className="flex items-start gap-3">
        <RefreshCw aria-hidden className="mt-0.5 size-5 shrink-0 text-link" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-foreground">
            {t('pwa.newVersionAvailable')}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {t('pwa.newVersionDescription')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={update.apply}
              disabled={isApplying}
            >
              {t(isApplying ? 'pwa.updating' : 'pwa.updateNow')}
            </Button>
            <Button onClick={update.dismiss} disabled={isApplying}>
              {t('pwa.later')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
