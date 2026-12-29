import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18nHooks';
import { useAppInstall, useAppUpdate } from '@/hooks/usePWA';
import { useRecentTools } from '@/hooks/useRecentTools';
import { cn } from '@/lib/utils';

/** Offer installation only to people who came back for a second tool */
const MIN_TOOLS_BEFORE_INSTALL = 2;

/**
 * Offers to install the app, as a part of the page that covers nothing. The
 * browser decides during the visit whether it can appear, so its place must
 * not move anything that is already visible.
 */
export function InstallPrompt({ className }: { className?: string }) {
  const { t } = useI18n();
  const { canInstall, dismissed, install, dismiss } = useAppInstall();
  const update = useAppUpdate();
  const { recentTools } = useRecentTools();

  // One prompt at a time, the update first
  const isUpdateShown = update.status !== 'idle' && !update.dismissed;
  if (
    !canInstall ||
    dismissed ||
    isUpdateShown ||
    recentTools.length < MIN_TOOLS_BEFORE_INSTALL
  ) {
    return null;
  }

  return (
    <section aria-label={t('pwa.installApp')} className={cn('text-sm', className)}>
      <p className="text-muted">{t('pwa.installAppDescription')}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" icon={Download} onClick={() => void install()}>
          {t('pwa.install')}
        </Button>
        <Button size="sm" variant="ghost" onClick={dismiss}>
          {t('pwa.notNow')}
        </Button>
      </div>
    </section>
  );
}
