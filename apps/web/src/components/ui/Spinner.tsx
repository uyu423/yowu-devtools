import { Loader2 } from 'lucide-react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { cn } from '@/lib/utils';

interface SpinnerProps {
  /** What is going on. Default: "Loading". */
  label?: string;
  className?: string;
}

/** Appears after 300 ms, so that something quick does not flash */
export function Spinner({ label, className }: SpinnerProps) {
  const { t } = useOptionalI18n();
  return (
    <div
      role="status"
      className={cn(
        'appear-late flex items-center justify-center gap-2 text-sm text-muted',
        className
      )}
      style={{ animationDuration: '300ms' }}
    >
      <Loader2 aria-hidden className="size-4 shrink-0 animate-spin" />
      {label ?? t('common.loading')}
    </div>
  );
}
