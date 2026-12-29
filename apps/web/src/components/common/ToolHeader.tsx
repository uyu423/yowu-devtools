import { RotateCcw, Share2 } from 'lucide-react';
import { BetaBadge } from '@/components/ui/BetaBadge';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/hooks/useI18nHooks';

interface ToolHeaderProps {
  title: string;
  description: string;
  onReset?: () => void;
  onShare?: () => void;
  beta?: boolean;
  /** The tool is not there yet: keeps the place of its two buttons free */
  isLoading?: boolean;
}

export function ToolHeader({
  title,
  description,
  onReset,
  onShare,
  beta,
  isLoading,
}: ToolHeaderProps) {
  const { t } = useI18n();

  return (
    <div className="mb-4 flex items-start justify-between gap-3 border-b border-line pb-4">
      <div className="min-w-0 break-words">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          {beta && <BetaBadge showTooltip />}
        </div>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        {/* As large as the two buttons and the space between them */}
        {isLoading && (
          <div className="h-9 w-20 pointer-coarse:h-11 pointer-coarse:w-24" />
        )}
        {onShare && (
          <IconButton
            icon={Share2}
            label={t('common.shareState')}
            onClick={onShare}
          />
        )}
        {onReset && (
          <IconButton
            icon={RotateCcw}
            label={t('common.resetTool')}
            onClick={onReset}
          />
        )}
      </div>
    </div>
  );
}
