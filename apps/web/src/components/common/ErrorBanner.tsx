import { useState } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { cn } from '@/lib/utils';

interface ErrorBannerProps {
  /** What happened */
  message: string;
  /** The reason or what to do, always visible */
  details?: string;
  /** Output of a parser or the network that only some users need, closed at first */
  technicalDetails?: string;
  className?: string;
}

/** Error of the input or of a request, directly above the result */
export function ErrorBanner({
  message,
  details,
  technicalDetails,
  className,
}: ErrorBannerProps) {
  const { t } = useOptionalI18n();
  const [isOpen, setIsOpen] = useState(false);
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2 rounded-lg border border-danger-border bg-danger-surface px-3 py-2 text-sm text-danger-text',
        className
      )}
    >
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="font-semibold">{message}</p>
        {details && <p className="mt-1 whitespace-pre-line">{details}</p>}
        {technicalDetails && (
          <>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setIsOpen(!isOpen)}
              className={cn(
                'mt-1 inline-flex min-h-6 cursor-pointer items-center gap-1 rounded-sm font-medium underline-offset-2 hover:underline pointer-coarse:min-h-8',
                FOCUS_RING
              )}
            >
              <ChevronDown
                aria-hidden
                className={cn('size-4', !isOpen && '-rotate-90')}
              />
              {t('common.details')}
            </button>
            {isOpen && (
              <pre className="mt-1 max-h-60 overflow-auto font-mono text-xs whitespace-pre-wrap">
                {technicalDetails}
              </pre>
            )}
          </>
        )}
      </div>
    </div>
  );
}
