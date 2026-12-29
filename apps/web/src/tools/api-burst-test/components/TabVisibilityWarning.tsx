import { useSyncExternalStore } from 'react';
import { Notice } from '@/components/common/Notice';
import { useI18n } from '@/hooks/useI18nHooks';

const subscribeToVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};
const isDocumentHidden = () => document.visibilityState === 'hidden';

/** Browsers slow down hidden tabs, which changes the result of a running test */
export function TabVisibilityWarning({ isRunning }: { isRunning: boolean }) {
  const { t } = useI18n();
  const isHidden = useSyncExternalStore(
    subscribeToVisibility,
    isDocumentHidden
  );
  if (!isRunning || !isHidden) return null;

  return (
    <Notice
      tone="danger"
      role="status"
      title={t('tool.apiBurstTest.warning.tabHidden')}
    >
      <p>{t('tool.apiBurstTest.warning.tabHiddenDesc')}</p>
    </Notice>
  );
}
