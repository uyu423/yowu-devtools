import { Copy, Download, RotateCcw, Settings } from 'lucide-react';

import type { ImageStudioState } from '../types';
import { PIPELINE_STEPS } from '../constants';
import React from 'react';
import { PipelineStep } from '@/components/common/PipelineStep';
import { Button } from '@/components/ui/Button';
import { iconButtonClasses } from '@/components/ui/controlStyles';
import { Tooltip } from '@/components/ui/Tooltip';

interface PipelinePanelProps {
  state: ImageStudioState;
  hasImage: boolean;
  isProcessing: boolean;
  isCopying?: boolean;
  onToggleStep: (stepId: 'crop' | 'resize' | 'rotate') => void;
  onResetPipeline: () => void;
  onExport: () => void;
  onCopyToClipboard?: () => void;
  onOpenPresets: () => void;
  t: (key: string) => string;
  children?: React.ReactNode;
}

export const PipelinePanel: React.FC<PipelinePanelProps> = ({
  state,
  hasImage,
  isProcessing,
  isCopying = false,
  onToggleStep,
  onResetPipeline,
  onExport,
  onCopyToClipboard,
  onOpenPresets,
  t,
  children,
}) => {
  const [expandedSteps, setExpandedSteps] = React.useState<Set<string>>(
    new Set(['crop', 'resize', 'rotate', 'export'])
  );

  // Detect Mac for keyboard shortcut display
  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  const copyShortcut = isMac ? '⌘C' : 'Ctrl+C';
  const exportShortcut = isMac ? '⌘↵' : 'Ctrl+Enter';
  const resetShortcut = isMac ? '⌘⇧R' : 'Ctrl+Shift+R';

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
      case 'crop':
        return state.cropEnabled;
      case 'resize':
        return state.resizeEnabled;
      case 'rotate':
        return state.rotateEnabled;
      case 'export':
        return true; // Export is always enabled when there's an image
      default:
        return false;
    }
  };

  const enabledStepsCount = [
    state.cropEnabled,
    state.resizeEnabled,
    state.rotateEnabled,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            {t('tool.imageStudio.pipeline')}
          </h2>
          <Tooltip
            content={`${t(
              'tool.imageStudio.resetPipeline'
            )} (${resetShortcut})`}
          >
            <button
              type="button"
              onClick={onResetPipeline}
              aria-label={t('tool.imageStudio.resetPipeline')}
              className={iconButtonClasses('sm')}
            >
              <RotateCcw aria-hidden className="size-4" />
            </button>
          </Tooltip>
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {enabledStepsCount} {t('tool.imageStudio.stepsEnabled')}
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
              title={t(`tool.imageStudio.${step.id}.title`)}
              isEnabled={isEnabled}
              onToggleEnabled={
                isExport
                  ? undefined
                  : () => onToggleStep(step.id as 'crop' | 'resize' | 'rotate')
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

      {/* Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        {/* Export Buttons */}
        <div className="flex flex-wrap gap-2">
          <Tooltip content={exportShortcut} className="flex-1">
            <Button
              variant="primary"
              icon={Download}
              onClick={onExport}
              disabled={!hasImage || isProcessing || isCopying}
              className="w-full"
            >
              {isProcessing ? t('common.processing') : t('common.download')}
            </Button>
          </Tooltip>
          {onCopyToClipboard && (
            <Tooltip content={copyShortcut}>
              <Button
                icon={Copy}
                onClick={onCopyToClipboard}
                disabled={!hasImage || isProcessing || isCopying}
              >
                {isCopying ? t('common.copying') : t('common.copy')}
              </Button>
            </Tooltip>
          )}
        </div>

        {/* Presets Button */}
        <Button icon={Settings} onClick={onOpenPresets} className="w-full">
          {t('common.preset.managePresets')}
        </Button>
      </div>
    </div>
  );
};
