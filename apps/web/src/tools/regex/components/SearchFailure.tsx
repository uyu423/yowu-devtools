import { RotateCw } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18nHooks';
import { TIME_LIMIT_MS } from '../searchClient';

interface SearchFailureProps {
  kind: 'timeout' | 'crash' | 'unavailable';
  isRetrying: boolean;
  onRetry: () => void;
}

/** Stands in place of the matches: nothing is known about them */
export function SearchFailure({
  kind,
  isRetrying,
  onRetry,
}: SearchFailureProps) {
  const { t } = useI18n();
  const { message, details } = {
    timeout: {
      message: t('tool.regex.searchStopped').replace(
        '{seconds}',
        String(TIME_LIMIT_MS / 1000)
      ),
      details: t('tool.regex.searchStoppedHint'),
    },
    crash: { message: t('common.workerCrash'), details: undefined },
    unavailable: {
      message: t('tool.regex.searchUnavailable'),
      details: t('tool.regex.searchUnavailableHint'),
    },
  }[kind];

  return (
    <>
      <ErrorBanner
        message={message}
        details={details}
        className="min-h-0 overflow-y-auto"
      />
      <Button
        icon={RotateCw}
        isLoading={isRetrying}
        onClick={onRetry}
        className="shrink-0 self-start"
      >
        {t('common.tryAgain')}
      </Button>
    </>
  );
}
