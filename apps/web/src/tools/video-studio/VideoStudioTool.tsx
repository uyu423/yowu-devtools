import { useRef, useState } from 'react';
import {
  Crop,
  Download,
  Maximize2,
  Play,
  Scissors,
  ScissorsLineDashed,
} from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Notice } from '@/components/common/Notice';
import { RunButton } from '@/components/common/RunButton';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { getRatio } from '@/components/studio/cropArea';
import { CropOverlay } from '@/components/studio/CropOverlay';
import { CropSettings } from '@/components/studio/CropSettings';
import { MediaPanel } from '@/components/studio/MediaPanel';
import { pickSettings } from '@/components/studio/pipelinePreset';
import { PipelinePresetDialog } from '@/components/studio/PipelinePresetDialog';
import { PipelineStep } from '@/components/studio/PipelineStep';
import { ResizeSettings } from '@/components/studio/ResizeSettings';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { StudioPanel } from '@/components/studio/StudioPanel';
import { useStudioShortcuts } from '@/components/studio/useStudioShortcuts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { useMediaFile } from '@/hooks/useMediaFile';
import { useToolSetup } from '@/hooks/useToolSetup';
import { CutSettings } from './components/CutSettings';
import { ExportSettings } from './components/ExportSettings';
import { ThumbnailPanel } from './components/ThumbnailPanel';
import { TrimSettings } from './components/TrimSettings';
import { VideoPreview } from './components/VideoPreview';
import {
  CROP_RATIOS,
  MAX_FILE_SIZE,
  MAX_SIZE,
  MOBILE_WARNING_THRESHOLD,
  RESIZE_PRESETS,
  toEven,
} from './constants';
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
import { formatSeconds, formatTime } from './time';
import type { VideoInfo, VideoStudioState } from './types';

/** About one frame at 20 fps */
const MIN_OUTPUT_SECONDS = 0.05;
/** Assumed until a video is open */
const NO_VIDEO: VideoInfo = { width: 1920, height: 1080, duration: 60 };

/** Steps that can be switched on, in the order in which they run */
const STEPS = ['trim', 'cut', 'crop', 'resize'] as const;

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
  /** The action that failed. The error is shown next to it. */
  source: 'file' | 'export' | 'thumbnail';
  message: string;
  details?: string;
  technicalDetails?: string;
}

export function VideoStudioTool() {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
    isMobile,
  } = useToolSetup<VideoStudioState>(
    'video-studio',
    'videoStudio',
    DEFAULT_STATE,
    { shareStateFilter }
  );
  const { media, open, close } = useMediaFile(readVideo);
  const { job, run, cancel } = useVideoJob();
  const leaveGuard = useLeaveGuard(job !== null, cancel);
  const {
    presets,
    addPreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  } = usePipelinePresets();
  const [error, setError] = useState<ToolError | null>(null);
  const [cropRatio, setCropRatio] =
    useState<(typeof CROP_RATIOS)[number]>('free');
  const [arePresetsOpen, setArePresetsOpen] = useState(false);
  const [isAskingToCancel, setIsAskingToCancel] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const info = media?.info ?? NO_VIDEO;
  const trimEnd = state.trimEnd || info.duration;
  const isExporting = job?.kind === 'export';
  const isExtracting = job?.kind === 'thumbnail';

  /** Moves the preview to a time chosen in one of the steps */
  const seek = (time: number) => {
    if (videoRef.current) videoRef.current.currentTime = time;
  };

  const openFile = async (file: File) => {
    const fail = (key: string) =>
      setError({ source: 'file', message: t(`tool.videoStudio.${key}`) });
    if (!file.type.startsWith('video/')) return fail('unsupportedFormat');
    if (file.size > MAX_FILE_SIZE) return fail('fileTooLarge');
    setError(null);
    try {
      const opened = await open(file);
      if (!opened) return;
      setCropRatio('free');
      updateState(getVideoSettings(opened));
      toast.success(
        t('common.fileLoadedSuccess').replace('{name}', () => file.name)
      );
    } catch {
      fail('failedToLoadVideo');
    }
  };

  const resetPipeline = () => {
    setCropRatio('free');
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
    setCropRatio('free');
    resetState();
  };

  const showResult = (
    result: VideoResult,
    source: ToolError['source'],
    failure: string
  ) => {
    if (result.success) {
      toast.success(t('common.fileDownloadSuccess'));
    } else if (result.code !== 'cancelled') {
      const hint = ERROR_HINTS[result.code];
      setError({
        source,
        message: t(failure),
        details: hint && t(hint),
        technicalDetails: result.detail,
      });
    }
  };

  const handleExport = async () => {
    if (isExporting) return;
    if (!media) {
      setError({
        source: 'export',
        message: t('tool.videoStudio.videoMissing'),
      });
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
      setError({
        source: 'export',
        message: t('tool.videoStudio.cut.nothingLeft'),
      });
      return;
    }
    setError(null);
    const result = await run(
      'export',
      (onProgress) => exportVideo(file, config, onProgress, duration),
      buildOutputFileName(file.name, state.exportSuffix, state.exportFormat)
    );
    showResult(result, 'export', 'tool.videoStudio.exportFailed');
  };

  const handleExtract = async () => {
    if (!media) {
      setError({
        source: 'thumbnail',
        message: t('tool.videoStudio.videoMissing'),
      });
      return;
    }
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
        source: 'thumbnail',
        message: t('tool.videoStudio.thumbnail.extractFailed'),
        details: t('tool.videoStudio.thumbnail.noFrame'),
      });
    } else {
      showResult(
        result,
        'thumbnail',
        'tool.videoStudio.thumbnail.extractFailed'
      );
    }
  };

  useStudioShortcuts({
    onOpen: () => inputRef.current?.click(),
    onRun: handleExport,
    onReset: resetPipeline,
  });
  useGlobalKeyDown((event) => {
    // Dialogs handle the key themselves and mark it as used
    if (event.key === 'Escape' && !event.defaultPrevented && isExporting) {
      event.preventDefault();
      setIsAskingToCancel(true);
    }
  });

  const stageText = job
    ? t(`tool.videoStudio.${STAGE_TEXTS[job.progress.stage]}`)
    : '';
  const progress = job && {
    label: job.progress.time
      ? t('tool.videoStudio.processingTime').replace(
          '{time}',
          `${formatSeconds(job.progress.time.done)} / ${formatSeconds(job.progress.time.total)}`
        )
      : stageText,
    value: job.progress.progress,
  };

  const renderError = (source: ToolError['source']) => {
    if (error?.source !== source) return null;
    const { message, details, technicalDetails } = error;
    return <ErrorBanner {...{ message, details, technicalDetails }} />;
  };
  const getStepProps = (step: (typeof STEPS)[number]) => ({
    number: STEPS.indexOf(step) + 1,
    title: t(`tool.videoStudio.${step}.title`),
    isEnabled: state[`${step}Enabled`],
    onToggle: (isEnabled: boolean) =>
      updateState({ [`${step}Enabled`]: isEnabled }),
  });
  const getStepNames = (settings: PipelineSettings) =>
    STEPS.filter((step) => settings[`${step}Enabled`]).map((step) =>
      t(`tool.videoStudio.${step}.title`)
    );

  const settings = (
    <StudioPanel
      stepCount={getStepNames(state).length}
      onReset={resetPipeline}
      onOpenPresets={() => setArePresetsOpen(true)}
      footer={
        <>
          {isExporting && progress && <ProgressBar {...progress} />}
          {renderError('export')}
          <RunButton
            label={t('common.studio.runExport')}
            icon={Play}
            isRunning={isExporting}
            onRun={handleExport}
            onStop={() => setIsAskingToCancel(true)}
          />
        </>
      }
    >
      <PipelineStep icon={Scissors} {...getStepProps('trim')}>
        <TrimSettings
          start={state.trimStart}
          end={trimEnd}
          duration={info.duration}
          onChange={updateState}
          onSeek={seek}
        />
      </PipelineStep>
      <PipelineStep icon={ScissorsLineDashed} {...getStepProps('cut')}>
        <CutSettings
          segments={state.cutSegments}
          duration={info.duration}
          onChange={(cutSegments) => updateState({ cutSegments })}
          onSeek={seek}
        />
      </PipelineStep>
      <PipelineStep icon={Crop} {...getStepProps('crop')}>
        <CropSettings
          ratios={CROP_RATIOS}
          ratio={cropRatio}
          area={media && state.cropArea}
          source={info}
          onChange={({ ratio, area }) => {
            if (ratio) setCropRatio(ratio);
            if (area) updateState({ cropArea: area });
          }}
        />
      </PipelineStep>
      <PipelineStep icon={Maximize2} {...getStepProps('resize')}>
        <ResizeSettings
          settings={state}
          onChange={updateState}
          source={info}
          max={MAX_SIZE}
          presets={RESIZE_PRESETS}
          roundSize={toEven}
        />
      </PipelineStep>
      <PipelineStep
        number={STEPS.length + 1}
        icon={Download}
        title={t('tool.videoStudio.export.title')}
      >
        <ExportSettings
          settings={state}
          fileName={media?.file.name ?? 'video'}
          duration={info.duration}
          outputDuration={getOutputDuration(
            getPipelineConfig(state, info),
            info.duration
          )}
          onChange={updateState}
        />
      </PipelineStep>
    </StudioPanel>
  );

  return (
    <>
      <StudioLayout
        header={
          <ToolHeader
            title={t('tool.videoStudio.title')}
            description={t('tool.videoStudio.description')}
            onReset={resetTool}
            onShare={handleShare}
            beta
          />
        }
        panel={settings}
      >
        {renderError('file')}
        {isMobile && media && media.file.size > MOBILE_WARNING_THRESHOLD && (
          <Notice role="status">{t('tool.videoStudio.mobileWarning')}</Notice>
        )}
        <MediaPanel
          accept="video/*"
          dropText={t('tool.videoStudio.dropVideoHere')}
          hints={[t('tool.videoStudio.supportedFormats')]}
          replaceText={t('tool.videoStudio.dropToReplace')}
          file={
            media && {
              name: media.file.name,
              details: `${info.width} × ${info.height}, ${formatTime(info.duration)}`,
            }
          }
          onFile={openFile}
          inputRef={inputRef}
        >
          {media && (
            <VideoPreview
              key={media.url}
              url={media.url}
              duration={info.duration}
              trimRange={
                state.trimEnabled
                  ? { start: state.trimStart, end: trimEnd }
                  : null
              }
              videoRef={videoRef}
            >
              {state.cropEnabled && state.cropArea && (
                <CropOverlay
                  area={state.cropArea}
                  source={info}
                  ratio={getRatio(cropRatio, info)}
                  onChange={(cropArea) => updateState({ cropArea })}
                />
              )}
            </VideoPreview>
          )}
        </MediaPanel>
        <ThumbnailPanel
          settings={state}
          duration={media?.info.duration ?? null}
          progress={isExtracting ? progress : null}
          onChange={updateState}
          onSeek={seek}
          onExtract={handleExtract}
          onStop={cancel}
          error={renderError('thumbnail')}
        />
      </StudioLayout>

      {/* The stages only: the time of the progress changes too often to hear it */}
      <p role="status" className="sr-only">
        {stageText}
      </p>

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
      <ConfirmDialog
        isOpen={leaveGuard.isAsking}
        onConfirm={leaveGuard.leave}
        onCancel={leaveGuard.stay}
        title={t('tool.videoStudio.leavePageTitle')}
        message={t('tool.videoStudio.leavePageWarning')}
        confirmLabel={t('tool.videoStudio.leavePage')}
        cancelLabel={t('tool.videoStudio.stayOnPage')}
      />
      <ConfirmDialog
        // The export may end while the question is open
        isOpen={isAskingToCancel && isExporting}
        onConfirm={() => {
          setIsAskingToCancel(false);
          cancel();
          toast.info(t('tool.videoStudio.processingCancelled'));
        }}
        onCancel={() => setIsAskingToCancel(false)}
        title={t('tool.videoStudio.cancelProcessingTitle')}
        message={t('tool.videoStudio.cancelProcessingWarning')}
        confirmLabel={t('tool.videoStudio.cancelProcessing')}
        cancelLabel={t('tool.videoStudio.continueProcessing')}
      />
    </>
  );
}
