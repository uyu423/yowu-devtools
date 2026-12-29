import { Square, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { useI18n } from '@/hooks/useI18nHooks';
import { getRunShortcut } from '@/lib/platform';

interface RunButtonProps {
  label: string;
  icon: LucideIcon;
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
}

/**
 * Main action of a request tool. While it runs, the same button stops it. It is never
 * disabled: `onRun` explains what is missing.
 */
export function RunButton({
  label,
  icon,
  isRunning,
  onRun,
  onStop,
}: RunButtonProps) {
  const { t } = useI18n();
  return (
    <Tooltip
      content={isRunning ? 'Esc' : getRunShortcut()}
      className="w-full sm:w-auto"
    >
      {/* One element for both, so that it keeps the focus */}
      <Button
        variant={isRunning ? 'danger' : 'primary'}
        icon={isRunning ? Square : icon}
        onClick={isRunning ? onStop : onRun}
        className="w-full sm:min-w-24"
      >
        {isRunning ? t('common.request.stop') : label}
      </Button>
    </Tooltip>
  );
}
