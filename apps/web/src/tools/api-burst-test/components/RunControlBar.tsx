/**
 * RunControlBar - Control buttons (Run/Stop/Reset) with progress indicator
 */

import React from 'react';
import { Play, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tooltip } from '@/components/ui/Tooltip';
import { useI18n } from '@/hooks/useI18nHooks';
import { ExtensionStatus } from '@/components/common/ExtensionStatus';
import type { ExtensionStatus as ExtensionStatusType } from '@/lib/extension';
import type { BurstProgress, LoadMode } from '../types';
import { formatNumber, formatDuration } from '../types';

interface RunControlBarProps {
  isRunning: boolean;
  canRun: boolean;
  /** Why the test cannot run or did not run */
  message?: string | null;
  progress: BurstProgress | null;
  loadMode: LoadMode;
  extensionStatus: ExtensionStatusType;
  includeCookies: boolean;
  onIncludeCookiesChange: (value: boolean) => void;
  onRun: () => void;
  onStop: () => void;
  onExtensionRetry?: () => void;
}

// Detect OS for keyboard shortcut display
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
const runShortcut = isMac ? '⌘↵' : 'Ctrl+Enter';

export const RunControlBar: React.FC<RunControlBarProps> = ({
  isRunning,
  canRun,
  message,
  progress,
  loadMode,
  extensionStatus,
  includeCookies,
  onIncludeCookiesChange,
  onRun,
  onStop,
  onExtensionRetry,
}) => {
  const { t } = useI18n();

  // Calculate progress percentage
  const progressPercent = progress
    ? loadMode.type === 'requests'
      ? (progress.completedRequests / progress.totalRequests) * 100
      : (progress.elapsedMs / progress.durationMs) * 100
    : 0;

  // Progress text
  const progressText = progress
    ? loadMode.type === 'requests'
      ? `${formatNumber(progress.completedRequests)} / ${formatNumber(progress.totalRequests)}`
      : `${formatDuration(progress.elapsedMs)} / ${formatDuration(progress.durationMs)}`
    : '';

  return (
    <div className={cn(
      'sticky top-0 z-10',
      'bg-white/90 dark:bg-gray-900/90 backdrop-blur-xs',
      'border-b border-gray-200 dark:border-gray-700',
      '-mx-4 md:-mx-6 px-4 md:px-6 py-3'
    )}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* Left: Run/Stop buttons + Extension Status */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <Tooltip content={runShortcut}>
                <Button
                  variant="primary"
                  icon={Play}
                  onClick={onRun}
                  disabled={!canRun}
                >
                  {t('tool.apiBurstTest.run')}
                </Button>
              </Tooltip>
            ) : (
              <Button
                variant="danger"
                icon={Square}
                onClick={onStop}
              >
                {t('tool.apiBurstTest.stop')}
              </Button>
            )}
          </div>
          
          {/* Extension Status Badge */}
          <ExtensionStatus
            status={extensionStatus}
            onRetry={onExtensionRetry}
          />
          
          {/* Include Cookies checkbox - only show when extension is connected */}
          {extensionStatus === 'connected' && (
            <CheckboxWithLabel
              label={t('tool.apiBurstTest.includeCookies')}
              help={t('tool.apiBurstTest.includeCookiesTooltip')}
              checked={includeCookies}
              onChange={onIncludeCookiesChange}
              disabled={isRunning}
            />
          )}
        </div>

        {/* Right: Progress info */}
        {isRunning && progress && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-foreground">
              {progressText}
            </span>
            <span className="text-muted">
              ({progress.currentRps.toFixed(1)} {t('tool.apiBurstTest.rpsUnit')})
            </span>
          </div>
        )}
      </div>

      {!isRunning && message && (
        <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          {message}
        </p>
      )}

      {/* Progress bar */}
      {isRunning && (
        <ProgressBar
          label={t('tool.apiBurstTest.running')}
          value={progressPercent}
          className="mt-2"
        />
      )}
    </div>
  );
};

export default RunControlBar;

