import { useId } from 'react';
import { useI18n } from '@/hooks/useI18nHooks';
import { Badge } from './Badge';
import { HelpTip } from './HelpTip';

interface BetaBadgeProps {
  /** Adds a help button. Not inside a link or button. */
  showTooltip?: boolean;
}

/** Marks experimental features that may be unstable */
export function BetaBadge({ showTooltip = false }: BetaBadgeProps) {
  const { t } = useI18n();
  const id = useId();

  const badge = <Badge tone="info">{t('sidebar.beta')}</Badge>;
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
