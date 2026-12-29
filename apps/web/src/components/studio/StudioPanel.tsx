import type { ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { isMac } from '@/lib/platform';

interface StudioPanelProps {
  /** Number of the steps that are switched on */
  stepCount: number;
  onReset: () => void;
  onOpenPresets: () => void;
  /** `PipelineStep`s */
  children: ReactNode;
  /** Export button with its progress and error, always visible */
  footer: ReactNode;
}

/** Steps of a studio in the order in which they run */
export function StudioPanel({
  stepCount,
  onReset,
  onOpenPresets,
  children,
  footer,
}: StudioPanelProps) {
  const { t } = useI18n();
  return (
    <Panel
      title={t('common.studio.pipeline')}
      summary={
        <Badge>
          {t('common.studio.stepsOn').replace('{count}', String(stepCount))}
        </Badge>
      }
      actions={
        <>
          <Button size="sm" onClick={onOpenPresets} className="my-0.5">
            {t('common.preset.managePresets')}
          </Button>
          <IconButton
            icon={RotateCcw}
            size="sm"
            label={`${t('common.studio.resetPipeline')} (${isMac() ? '⌘⇧R' : 'Ctrl+Shift+R'})`}
            onClick={onReset}
          />
        </>
      }
      className="xl:h-full"
      contentClassName="flex flex-col"
    >
      {/* The margin keeps a focused control above the bar with the export button */}
      <div className="**:scroll-mb-32 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
        {children}
      </div>
      <div className="sticky bottom-0 z-10 space-y-3 rounded-b-lg border-t border-line bg-surface p-3 xl:static">
        {footer}
      </div>
    </Panel>
  );
}
