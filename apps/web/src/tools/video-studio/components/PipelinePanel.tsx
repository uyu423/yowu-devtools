import React from 'react';
import {
  Crop,
  Download,
  Maximize2,
  Play,
  RotateCcw,
  Scissors,
  ScissorsLineDashed,
  Settings,
} from 'lucide-react';
import { PipelineStep } from '@/components/studio/PipelineStep';
import { Button } from '@/components/ui/Button';
import { iconButtonClasses } from '@/components/ui/controlStyles';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tooltip } from '@/components/ui/Tooltip';
import { getRunShortcut, isMac } from '@/lib/platform';
import type { VideoStudioState } from '../types';

const STEPS = [
  { id: 'trim', icon: Scissors },
  { id: 'cut', icon: ScissorsLineDashed },
  { id: 'crop', icon: Crop },
  { id: 'resize', icon: Maximize2 },
  { id: 'export', icon: Download },
] as const;

type StepId = 'trim' | 'cut' | 'crop' | 'resize';

interface PipelinePanelProps {
  state: VideoStudioState;
  hasVideo: boolean;
  /** Null unless an export is running */
  progress: { label: string; value: number } | null;
  onToggleStep: (stepId: StepId) => void;
  onResetPipeline: () => void;
  onExport: () => void;
  onCancel: () => void;
  onOpenPresets: () => void;
  t: (key: string) => string;
  children?: React.ReactNode;
}

export function PipelinePanel({
  state,
  hasVideo,
  progress,
  onToggleStep,
  onResetPipeline,
  onExport,
  onCancel,
  onOpenPresets,
  t,
  children,
}: PipelinePanelProps) {
  const [closedSteps, setClosedSteps] = React.useState<string[]>([]);
  const isProcessing = progress !== null;
  const resetShortcut = isMac() ? '⌘⇧R' : 'Ctrl+Shift+R';

  const isEnabled = (id: (typeof STEPS)[number]['id']) =>
    id === 'export' || state[`${id}Enabled`];
  const enabledStepsCount = STEPS.filter(
    ({ id }) => id !== 'export' && isEnabled(id)
  ).length;

  const toggleOpen = (id: string) =>
    setClosedSteps((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]
    );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            {t('tool.videoStudio.pipeline')}
          </h2>
          <Tooltip
            content={`${t('tool.videoStudio.resetPipeline')} (${resetShortcut})`}
          >
            <button
              type="button"
              onClick={onResetPipeline}
              disabled={isProcessing}
              aria-label={t('tool.videoStudio.resetPipeline')}
              className={iconButtonClasses('sm')}
            >
              <RotateCcw aria-hidden className="size-4" />
            </button>
          </Tooltip>
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {enabledStepsCount} {t('tool.videoStudio.stepsEnabled')}
        </span>
      </div>

      {/* Pipeline Steps */}
      <div className="flex-1 overflow-y-auto">
        {STEPS.map(({ id, icon }, index) => (
          <PipelineStep
            key={id}
            number={index + 1}
            icon={icon}
            title={t(`tool.videoStudio.${id}.title`)}
            isEnabled={isEnabled(id)}
            onToggleEnabled={
              id === 'export' ? undefined : () => onToggleStep(id)
            }
            isOpen={!closedSteps.includes(id)}
            onToggleOpen={() => toggleOpen(id)}
            t={t}
          >
            {React.Children.toArray(children).find(
              (child) =>
                React.isValidElement<{ 'data-step'?: string }>(child) &&
                child.props['data-step'] === id
            )}
          </PipelineStep>
        ))}
      </div>

      {progress && (
        <ProgressBar {...progress} className="border-t border-line px-4 py-3" />
      )}

      {/* Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        {isProcessing && (
          <Tooltip content="Esc" className="w-full">
            <Button variant="danger" onClick={onCancel} className="w-full">
              {t('common.cancel')}
            </Button>
          </Tooltip>
        )}
        <Tooltip content={getRunShortcut()} className="w-full">
          <Button
            variant="primary"
            icon={Play}
            onClick={onExport}
            disabled={!hasVideo || isProcessing}
            className="w-full"
          >
            {isProcessing
              ? t('common.processing')
              : t('tool.videoStudio.runExport')}
          </Button>
        </Tooltip>
        <Button
          icon={Settings}
          onClick={onOpenPresets}
          disabled={isProcessing}
          className="w-full"
        >
          {t('common.preset.managePresets')}
        </Button>
      </div>
    </div>
  );
}
