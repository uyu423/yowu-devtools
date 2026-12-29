import { useId } from 'react';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import { Badge } from './Badge';
import { HelpTip } from './HelpTip';

interface BetaBadgeProps {
  /** Adds a help button. Not inside a link or button. */
  showTooltip?: boolean;
  className?: string;
  /** Dot only mode (for collapsed sidebar) */
  dotOnly?: boolean;
}

/** Marks experimental features that may be unstable */
export function BetaBadge({
  showTooltip = false,
  className,
  dotOnly = false,
}: BetaBadgeProps) {
  const { t } = useI18n();
  const id = useId();

  if (dotOnly) {
    return (
      <span
        className={cn(
          'size-1.5 rounded-full bg-accent ring-1 ring-surface',
          className
        )}
      />
    );
  }

  const badge = (
    <Badge tone="info" className={className}>
      {t('sidebar.beta')}
    </Badge>
  );
  return showTooltip ? (
    <span className="inline-flex items-center gap-1">
      <span id={id} className="inline-flex">
        {badge}
      </span>
      <HelpTip
        content={t('sidebar.betaTooltip')}
        labelId={id}
        position="bottom"
      />
    </span>
  ) : (
    badge
  );
}
