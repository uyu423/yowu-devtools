import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { pickSettings } from '@/components/studio/pipelinePreset';
import { PipelinePresetDialog } from '@/components/studio/PipelinePresetDialog';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { useMediaFile } from '@/hooks/useMediaFile';
import { useToolSetup } from '@/hooks/useToolSetup';
import {
  CancelConfirmModal,
  CropPanel,
  CutPanel,
  ExportPanel,
  LeaveConfirmModal,
  PipelinePanel,
  ResizePanel,
  ThumbnailPanel,
  TrimPanel,
  VideoPreview,
} from './components';
import { MAX_FILE_SIZE } from './constants';
import { buildOutputFileName, buildThumbnailFileName } from './formats';
import { usePipelinePresets } from './hooks/usePipelinePresets';
import { useVideoJob } from './hooks/useVideoJob';
import { exportVideo } from './processing/exportVideo';
import { extractThumbnail } from './processing/extractThumbnail';
import { getOutputDuration } from './processing/timeline';
import type {
  VideoErrorCode,
  VideoProgress,
  VideoResult,
} from './processing/types';
import { readVideo } from './readVideo';
import {
  DEFAULT_STATE,
  getPipelineConfig,
  getVideoSettings,
  PIPELINE_KEYS,
  shareStateFilter,
  type PipelineSettings,
} from './state';
import { formatSeconds } from './time';
import type { VideoInfo, VideoStudioState } from './types';

/** About one frame at 20 fps */
const MIN_OUTPUT_SECONDS = 0.05;
/** Assumed until a video is open */
const NO_VIDEO: VideoInfo = { width: 1920, height: 1080, duration: 60 };

const STAGE_TEXTS: Record<VideoProgress['stage'], string> = {
  'loading-engine': 'loadingEngine',
  preparing: 'preparing',
  processing: 'processing',
  finalizing: 'finalizing',
  complete: 'complete',
};

/** What the user can do about an error. The others only have technical details. */
const ERROR_HINTS: Partial<Record<VideoErrorCode, string>> = {
  engineNotLoaded: 'tool.videoStudio.engineNotLoaded',
  outOfMemory: 'tool.videoStudio.outOfMemory',
};

interface ToolError {
  message: string;
  details?: string;
  technicalDetails?: string;
}

const getStepNames = (settings: PipelineSettings) => [
  ...(settings.trimEnabled ? ['Trim'] : []),
  ...(settings.cutEnabled ? ['Cut'] : []),
  ...(settings.cropEnabled ? ['Crop'] : []),
  ...(settings.resizeEnabled ? ['Resize'] : []),
];

export function VideoStudioTool() {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup<VideoStudioState>(
      'video-studio',
      'videoStudio',
      DEFAULT_STATE,
      { shareStateFilter }
    );
  const { media, open, close } = useMediaFile(readVideo);
  const { job, run, cancel } = useVideoJob();
  const leaveGuard = useLeaveGuard(job !== null, cancel);
  const { presets, addPreset, removePreset, clearAllPresets, exportPresets, importPresets } =
    usePipelinePresets();
  const [error, setError] = useState<ToolError | null>(null);
  const [arePresetsOpen, setArePresetsOpen] = useState(false);
  const [isAskingToCancel, setIsAskingToCancel] = useState(false);
  // Move the preview to a time chosen in one of the panels
  const [seekTo, setSeekTo] = useState<{ time: number } | null>(null);
  const handleSeek = (time: number) => setSeekTo({ time });

  const info = media?.info ?? NO_VIDEO;
  const isExporting = job?.kind === 'export';
  const isExtracting = job?.kind === 'thumbnail';

  const openFile = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      setError({ message: t('tool.videoStudio.unsupportedFormat') });
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError({ message: t('tool.videoStudio.fileTooLarge') });
      return;
    }
    setError(null);
    try {
      const opened = await open(file);
      if (!opened) return;
      updateState(getVideoSettings(opened));
      toast.success(
        t('common.fileLoadedSuccess').replace('{name}', () => file.name)
      );
    } catch {
      setError({ message: t('tool.videoStudio.failedToLoadVideo') });
    }
  };

  const resetPipeline = () => {
    updateState({
      ...DEFAULT_STATE,
      ...(media && getVideoSettings(media.info)),
    });
    toast.success(t('common.reset'));
  };

  const resetTool = () => {
    if (job) cancel();
    close();
    setError(null);
    resetState();
  };

  const showResult = (result: VideoResult, failure: string) => {
    if (result.success) {
      toast.success(t('common.fileDownloadSuccess'));
    } else if (result.code !== 'cancelled') {
      const hint = ERROR_HINTS[result.code];
      setError({
        message: t(failure),
        details: hint && t(hint),
        technicalDetails: result.detail,
      });
    }
  };

  const handleExport = async () => {
    if (isExporting) return;
    if (!media) {
      setError({ message: t('tool.videoStudio.videoMissing') });
      return;
    }
    if (isExtracting) {
      toast.error(t('tool.videoStudio.thumbnailInProgress'));
      return;
    }
    const { file } = media;
    const { duration } = media.info;
    const config = getPipelineConfig(state, media.info);
    if (
      state.cutEnabled &&
      getOutputDuration(config, duration) < MIN_OUTPUT_SECONDS
    ) {
      setError({ message: t('tool.videoStudio.cut.nothingLeft') });
      return;
    }
    setError(null);
    const result = await run(
      'export',
      (onProgress) => exportVideo(file, config, onProgress, duration),
      buildOutputFileName(file.name, state.exportSuffix, state.exportFormat)
    );
    showResult(result, 'tool.videoStudio.exportFailed');
  };

  const handleExtract = async () => {
    if (!media || isExtracting) return;
    if (isExporting) {
      toast.error(t('tool.videoStudio.exportInProgress'));
      return;
    }
    const { file } = media;
    const { thumbnailTime, thumbnailFormat } = state;
    // There is no frame at the very end
    const lastTime = Math.max(0, media.info.duration - 0.1);
    const time = Math.min(Math.max(0, thumbnailTime), lastTime);
    setError(null);
    const result = await run(
      'thumbnail',
      (onProgress) =>
        extractThumbnail(file, { time, format: thumbnailFormat }, onProgress),
      buildThumbnailFileName(file.name, thumbnailTime, thumbnailFormat)
    );
    if (!result.success && result.code === 'noOutput') {
      setError({
        message: t('tool.videoStudio.thumbnail.extractFailed'),
        details: t('tool.videoStudio.thumbnail.noFrame'),
      });
    } else {
      showResult(result, 'tool.videoStudio.thumbnail.extractFailed');
    }
  };

  const getProgressText = ({ stage, time }: VideoProgress) =>
    time
      ? t('tool.videoStudio.processingTime').replace(
          '{time}',
          `${formatSeconds(time.done)} / ${formatSeconds(time.total)}`
        )
      : t(`tool.videoStudio.${STAGE_TEXTS[stage]}`);

  useGlobalKeyDown((event) => {
    if (event.metaKey || event.ctrlKey) {
      if (event.key === 'o') {
        event.preventDefault();
        const input =
          document.getElementById('video-studio-file-input') ??
          document.getElementById('video-studio-replace-input');
        input?.click();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (media && !job) handleExport();
      } else if (event.shiftKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        resetPipeline();
      }
      return;
    }
    // Dialogs handle the key themselves and mark it as used
    if (event.key === 'Escape' && !event.defaultPrevented && isExporting) {
      event.preventDefault();
      setIsAskingToCancel(true);
    }
  });

  return (
    <div className="flex flex-col min-h-full lg:h-full">
      <div className="p-4 md:p-6 border-b border-gray-200 dark:border-gray-700">
        <ToolHeader
          title={t('tool.videoStudio.title')}
          description={t('tool.videoStudio.description')}
          onReset={resetTool}
          onShare={handleShare}
          beta
        />
      </div>

      {error && (
        <div className="px-4 md:px-6 pt-4">
          <ErrorBanner {...error} />
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 lg:overflow-hidden">
        {/* Preview Area */}
        <div className="flex-1 p-4 md:p-6 overflow-auto space-y-4">
          <VideoPreview
            videoUrl={media?.url ?? null}
            metadata={media?.info ?? null}
            cropArea={state.cropArea}
            trimRange={
              state.trimEnabled
                ? { start: state.trimStart, end: state.trimEnd }
                : null
            }
            showCropOverlay={state.cropEnabled}
            showTrimOverlay={state.trimEnabled}
            thumbnailTime={state.thumbnailTime}
            seekTo={seekTo}
            onFileSelect={openFile}
            onCropAreaChange={
              state.cropEnabled
                ? (cropArea) => updateState({ cropArea })
                : undefined
            }
            t={t}
          />

          {/* Thumbnail Extraction - Separate from Pipeline */}
          <ThumbnailPanel
            thumbnailTime={state.thumbnailTime}
            thumbnailFormat={state.thumbnailFormat}
            videoDuration={media?.info.duration ?? 0}
            hasVideo={media !== null}
            isExtracting={isExtracting}
            onTimeChange={(thumbnailTime) => updateState({ thumbnailTime })}
            onFormatChange={(thumbnailFormat) =>
              updateState({ thumbnailFormat })
            }
            onSeekTo={handleSeek}
            onExtract={handleExtract}
            t={t}
          />

          {/* Bug Report Link */}
          <div className="flex justify-center">
            <a
              href="https://github.com/uyu423/yowu-devtools/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
            >
              <span>{t('sidebar.reportBug')}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>

          <GoogleAdsenseBlock />
        </div>

        {/* Pipeline Panel */}
        <div className="w-full lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-y-auto">
          <PipelinePanel
            state={state}
            hasVideo={media !== null}
            progress={
              isExporting
                ? {
                    label: getProgressText(job.progress),
                    value: job.progress.progress,
                  }
                : null
            }
            onToggleStep={(step) => {
              const key = `${step}Enabled` as const;
              updateState({ [key]: !state[key] });
            }}
            onResetPipeline={resetPipeline}
            onExport={handleExport}
            onCancel={() => setIsAskingToCancel(true)}
            onOpenPresets={() => setArePresetsOpen(true)}
            t={t}
          >
            <TrimPanel
              data-step="trim"
              trimStart={state.trimStart}
              trimEnd={state.trimEnd || info.duration}
              videoDuration={info.duration}
              outputDuration={getOutputDuration(
                getPipelineConfig(state, info),
                info.duration
              )}
              onStartChange={(trimStart) => updateState({ trimStart })}
              onEndChange={(trimEnd) => updateState({ trimEnd })}
              onSeekTo={handleSeek}
              t={t}
              disabled={!state.trimEnabled}
            />
            <CutPanel
              data-step="cut"
              cutSegments={state.cutSegments}
              videoDuration={info.duration}
              onSegmentsChange={(cutSegments) => updateState({ cutSegments })}
              onSeekTo={handleSeek}
              t={t}
              disabled={!state.cutEnabled}
            />
            <CropPanel
              data-step="crop"
              cropArea={state.cropArea}
              videoWidth={info.width}
              videoHeight={info.height}
              onCropAreaChange={(cropArea) => updateState({ cropArea })}
              onResetCrop={() => {
                if (!media) return;
                const { cropArea } = getVideoSettings(media.info);
                updateState({ cropArea });
              }}
              t={t}
              disabled={!state.cropEnabled}
            />
            <ResizePanel
              data-step="resize"
              width={state.resizeWidth}
              height={state.resizeHeight}
              lockAspect={state.resizeLockAspect}
              mode={state.resizeMode}
              originalWidth={info.width}
              originalHeight={info.height}
              onWidthChange={(resizeWidth) => updateState({ resizeWidth })}
              onHeightChange={(resizeHeight) => updateState({ resizeHeight })}
              onLockAspectChange={(resizeLockAspect) =>
                updateState({ resizeLockAspect })
              }
              onModeChange={(resizeMode) => updateState({ resizeMode })}
              t={t}
              disabled={!state.resizeEnabled}
            />
            <ExportPanel
              data-step="export"
              format={state.exportFormat}
              qualityPreset={state.qualityPreset}
              suffix={state.exportSuffix}
              originalFileName={media?.file.name ?? 'video'}
              onFormatChange={(exportFormat) => updateState({ exportFormat })}
              onQualityPresetChange={(qualityPreset) =>
                updateState({ qualityPreset })
              }
              onSuffixChange={(exportSuffix) => updateState({ exportSuffix })}
              t={t}
            />
          </PipelinePanel>
        </div>
      </div>

      <ShareModal {...shareModalProps} />

      <PipelinePresetDialog
        isOpen={arePresetsOpen}
        onClose={() => setArePresetsOpen(false)}
        presets={presets}
        onSelect={({ settings }) =>
          updateState(pickSettings(settings, PIPELINE_KEYS))
        }
        onAddPreset={addPreset}
        onRemovePreset={removePreset}
        onClearAll={clearAllPresets}
        onExport={exportPresets}
        onImport={importPresets}
        settings={pickSettings(state, PIPELINE_KEYS)}
        getSteps={getStepNames}
      />

      <LeaveConfirmModal
        isOpen={leaveGuard.isAsking}
        onConfirm={leaveGuard.leave}
        onCancel={leaveGuard.stay}
        t={t}
      />

      <CancelConfirmModal
        // The export may end while the question is open
        isOpen={isAskingToCancel && isExporting}
        onConfirm={() => {
          setIsAskingToCancel(false);
          cancel();
          toast.info(t('tool.videoStudio.processingCancelled'));
        }}
        onCancel={() => setIsAskingToCancel(false)}
        t={t}
      />
    </div>
  );
}
