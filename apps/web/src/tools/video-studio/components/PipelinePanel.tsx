import { Play, RotateCcw, Settings } from 'lucide-react';
import type { ProcessingState, VideoStudioState } from '../types';

import { PIPELINE_STEPS } from '../constants';
import React from 'react';
import { PipelineStep } from '@/components/common/PipelineStep';
import { Button } from '@/components/ui/Button';
import { iconButtonClasses } from '@/components/ui/controlStyles';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tooltip } from '@/components/ui/Tooltip';

interface PipelinePanelProps {
  state: VideoStudioState;
  hasVideo: boolean;
  processingState: ProcessingState;
  onToggleStep: (stepId: 'trim' | 'cut' | 'crop' | 'resize') => void;
  onResetPipeline: () => void;
  onExport: () => void;
  onCancel: () => void;
  onOpenPresets: () => void;
  t: (key: string) => string;
  children?: React.ReactNode;
}

export const PipelinePanel: React.FC<PipelinePanelProps> = ({
  state,
  hasVideo,
  processingState,
  onToggleStep,
  onResetPipeline,
  onExport,
  onCancel,
  onOpenPresets,
  t,
  children,
}) => {
  const [expandedSteps, setExpandedSteps] = React.useState<Set<string>>(
    new Set(['trim', 'cut', 'crop', 'resize', 'export'])
  );

  // Detect Mac for keyboard shortcut display
  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  const exportShortcut = isMac ? '⌘↵' : 'Ctrl+Enter';
  const resetShortcut = isMac ? '⌘⇧R' : 'Ctrl+Shift+R';
  const cancelShortcut = 'Esc';

  const toggleExpand = (stepId: string) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) {
        next.delete(stepId);
      } else {
        next.add(stepId);
      }
      return next;
    });
  };

  const getStepEnabled = (stepId: string): boolean => {
    switch (stepId) {
      case 'trim':
        return state.trimEnabled;
      case 'cut':
        return state.cutEnabled;
      case 'crop':
        return state.cropEnabled;
      case 'resize':
        return state.resizeEnabled;
      case 'export':
        return true;
      default:
        return false;
    }
  };

  const enabledStepsCount = [
    state.trimEnabled,
    state.cutEnabled,
    state.cropEnabled,
    state.resizeEnabled,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            {t('tool.videoStudio.pipeline')}
          </h2>
          <Tooltip
            content={`${t(
              'tool.videoStudio.resetPipeline'
            )} (${resetShortcut})`}
          >
            <button
              type="button"
              onClick={onResetPipeline}
              disabled={processingState.isProcessing}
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
        {PIPELINE_STEPS.map((step, index) => {
          const isEnabled = getStepEnabled(step.id);
          const isExpanded = expandedSteps.has(step.id);
          const isExport = step.id === 'export';

          return (
            <PipelineStep
              key={step.id}
              number={index + 1}
              icon={step.icon}
              title={t(`tool.videoStudio.${step.id}.title`)}
              isEnabled={isEnabled}
              onToggleEnabled={
                isExport
                  ? undefined
                  : () =>
                      onToggleStep(
                        step.id as 'trim' | 'cut' | 'crop' | 'resize'
                      )
              }
              isOpen={isExpanded}
              onToggleOpen={() => toggleExpand(step.id)}
              t={t}
            >
              {React.Children.toArray(children).find(
                (child) =>
                  React.isValidElement<{ 'data-step'?: string }>(child) &&
                  child.props['data-step'] === step.id
              )}
            </PipelineStep>
          );
        })}
      </div>

      {/* Processing Progress - Above Actions */}
      {processingState.isProcessing && (
        <ProgressBar
          label={processingState.message}
          value={processingState.progress}
          className="border-t border-line px-4 py-3"
        />
      )}

      {/* Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        {/* Cancel Button - Show only during processing */}
        {processingState.isProcessing && processingState.canCancel && (
          <Tooltip content={cancelShortcut} className="w-full">
            <Button variant="danger" onClick={onCancel} className="w-full">
              {t('common.cancel')}
            </Button>
          </Tooltip>
        )}

        {/* Export Button */}
        <Tooltip content={exportShortcut} className="w-full">
          <Button
            variant="primary"
            icon={Play}
            onClick={onExport}
            disabled={!hasVideo || processingState.isProcessing}
            className="w-full"
          >
            {processingState.isProcessing
              ? t('common.processing')
              : t('tool.videoStudio.runExport')}
          </Button>
        </Tooltip>

        {/* Presets Button */}
        <Button
          icon={Settings}
          onClick={onOpenPresets}
          disabled={processingState.isProcessing}
          className="w-full"
        >
          {t('common.preset.managePresets')}
        </Button>
      </div>
    </div>
  );
};
