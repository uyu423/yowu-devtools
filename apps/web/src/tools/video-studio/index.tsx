/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { useLocation } from 'react-router-dom';
import type { ToolDefinition } from '@/tools/types';
import { Video, ExternalLink } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useTitle } from '@/hooks/useTitle';
import { useI18n } from '@/hooks/useI18nHooks';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { toast } from 'sonner';

import type {
  VideoStudioState,
  VideoMetadata,
  CropArea,
  ProcessingState,
  CutSegment,
  ThumbnailFormat,
} from './types';
import {
  DEFAULT_STATE,
  MAX_FILE_SIZE,
  SUPPORTED_INPUT_FORMATS,
  buildOutputFileName,
  toEven,
} from './constants';
import {
  executeVideoPipeline,
  getOutputDuration,
  extractThumbnail,
  downloadResult,
  downloadThumbnail,
  cancelFFmpeg,
  resetCancelledState,
  wasCancelled,
  type VideoPipelineConfig,
  type ThumbnailConfig,
  type VideoProcessingProgress,
  getFileExtension,
} from './processing';
import {
  VideoPreview,
  PipelinePanel,
  PipelinePresetModal,
  ThumbnailPanel,
  TrimPanel,
  CutPanel,
  CropPanel,
  ResizePanel,
  ExportPanel,
  LeaveConfirmModal,
  CancelConfirmModal,
} from './components';
import {
  usePipelinePresets,
  type VideoPipelinePreset,
} from './hooks/usePipelinePresets';
import { setPopStateGuard } from './popStateGuard';

const INITIAL_PROCESSING_STATE: ProcessingState = {
  isProcessing: false,
  progress: 0,
  stage: 'idle',
  message: '',
  error: null,
  canCancel: false,
};

// About one frame at 20 fps
const MIN_OUTPUT_SECONDS = 0.05;

const VideoStudioTool: React.FC = () => {
  const { t } = useI18n();
  useTitle(t('tool.videoStudio.title'));

  const {
    state,
    updateState,
    resetState,
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
  } = useToolState<VideoStudioState>('video-studio', DEFAULT_STATE, {
    shareStateFilter: ({
      // Thumbnail is separate - not part of pipeline
      trimEnabled,
      cutEnabled,
      cropEnabled,
      resizeEnabled,
      trimStart,
      trimEnd,
      resizeWidth,
      resizeHeight,
      resizeLockAspect,
      resizeMode,
      exportFormat,
      qualityPreset,
      exportSuffix,
    }) => ({
      trimEnabled,
      cutEnabled,
      cropEnabled,
      resizeEnabled,
      // Thumbnail settings are not shared (separate action)
      thumbnailTime: 0,
      thumbnailFormat: 'jpeg' as ThumbnailFormat,
      trimStart,
      trimEnd,
      cutSegments: [], // Don't share segments (video-specific)
      cropArea: null, // Don't share crop area (video-specific)
      resizeWidth,
      resizeHeight,
      resizeLockAspect,
      resizeMode,
      exportFormat,
      qualityPreset,
      exportSuffix,
    }),
  });

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.videoStudio.title'),
  });

  // Video state
  const [videoFile, setVideoFile] = React.useState<File | null>(null);
  const [videoUrl, setVideoUrl] = React.useState<string | null>(null);
  const [videoMetadata, setVideoMetadata] =
    React.useState<VideoMetadata | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [processingState, setProcessingState] = React.useState<ProcessingState>(
    INITIAL_PROCESSING_STATE
  );

  // Thumbnail extraction state (separate from pipeline)
  const [isExtractingThumbnail, setIsExtractingThumbnail] =
    React.useState(false);

  // Preset modal state
  const [presetModalOpen, setPresetModalOpen] = React.useState(false);
  const {
    presets,
    addPreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  } = usePipelinePresets();

  // Navigation blocking when processing
  const isProcessingAny = processingState.isProcessing || isExtractingThumbnail;
  const location = useLocation();

  // Ref to track downloading state - used to skip beforeunload during file download
  // React state updates are async, so we need a ref for synchronous checks
  const isDownloadingRef = React.useRef(false);

  // Ref to track intentional navigation - used to skip beforeunload when user confirms leaving
  const isIntentionalNavigationRef = React.useRef(false);

  // Leave confirmation modal state
  const [leaveModalOpen, setLeaveModalOpen] = React.useState(false);
  const [pendingNavigation, setPendingNavigation] = React.useState<{
    type: 'link' | 'popstate';
    url?: string;
  } | null>(null);

  // Cancel confirmation modal state
  const [cancelConfirmModalOpen, setCancelConfirmModalOpen] =
    React.useState(false);

  // Handle leave confirmation
  const handleLeaveConfirm = React.useCallback(() => {
    cancelFFmpeg();
    setLeaveModalOpen(false);

    // Set intentional navigation flag to skip beforeunload warning
    isIntentionalNavigationRef.current = true;

    if (pendingNavigation?.type === 'link' && pendingNavigation.url) {
      // Navigate to the stored URL
      window.location.href = pendingNavigation.url;
    } else if (pendingNavigation?.type === 'popstate') {
      // Allow the back navigation
      window.history.back();
    }

    setPendingNavigation(null);
  }, [pendingNavigation]);

  const handleLeaveCancel = React.useCallback(() => {
    setLeaveModalOpen(false);
    setPendingNavigation(null);
  }, []);

  // Block SPA navigation when processing (intercept link clicks)
  React.useEffect(() => {
    if (!isProcessingAny) return;
    isIntentionalNavigationRef.current = false;
    const { href } = window.location;
    const historyState: unknown = window.history.state;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest('a');

      // Skip download links (they have download attribute) - these are for file downloads, not navigation
      // Also skip external links (with target="_blank") and blob: URLs
      if (
        link &&
        link.href &&
        !link.target &&
        !link.download &&
        !link.href.startsWith('blob:')
      ) {
        const url = new URL(link.href);
        // Check if it's an internal navigation (same origin, different path)
        if (
          url.origin === window.location.origin &&
          url.pathname !== location.pathname
        ) {
          e.preventDefault();
          e.stopPropagation();
          setPendingNavigation({ type: 'link', url: link.href });
          setLeaveModalOpen(true);
        }
      }
    };

    // Handle browser back/forward buttons
    const handlePopState = (e: PopStateEvent) => {
      // The user already confirmed leaving
      if (isIntentionalNavigationRef.current) return;

      // Keep the router from showing the other page, and put this one back
      e.stopImmediatePropagation();
      window.history.pushState(historyState, '', href);
      setPendingNavigation({ type: 'popstate' });
      setLeaveModalOpen(true);
    };

    document.addEventListener('click', handleClick, true);
    setPopStateGuard(handlePopState);

    return () => {
      document.removeEventListener('click', handleClick, true);
      setPopStateGuard(null);
    };
  }, [isProcessingAny, location.pathname]);

  // Block browser close/refresh when processing
  React.useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // Skip if we're in the middle of downloading a file
      // The download link.click() triggers beforeunload, but we want to allow it
      if (isDownloadingRef.current) {
        return;
      }

      // Skip if user has already confirmed leaving via our custom modal
      // This prevents duplicate warnings (modal + browser native dialog)
      if (isIntentionalNavigationRef.current) {
        return;
      }

      if (isProcessingAny) {
        e.preventDefault();
        e.returnValue = t('tool.videoStudio.leavePageWarning');
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isProcessingAny, t]);

  // Handle file selection
  const handleFileSelect = React.useCallback(
    (file: File) => {
      setError(null);

      // Validate file type
      if (
        !SUPPORTED_INPUT_FORMATS.includes(file.type) &&
        !file.type.startsWith('video/')
      ) {
        setError(t('tool.videoStudio.unsupportedFormat'));
        return;
      }

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        setError(t('tool.videoStudio.fileTooLarge'));
        return;
      }

      // Create object URL for preview. The current one stays valid until this one is
      // known to work; the cleanup effect below revokes it then.
      const url = URL.createObjectURL(file);

      // Load video to get metadata
      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        setVideoFile(file);
        setVideoUrl(url);
        setVideoMetadata({
          fileName: file.name,
          fileSize: file.size,
          width: video.videoWidth,
          height: video.videoHeight,
          duration: video.duration,
          type: file.type,
        });

        // Initialize state based on video
        updateState({
          cropArea: {
            x: 0,
            y: 0,
            width: video.videoWidth,
            height: video.videoHeight,
          },
          resizeWidth: toEven(video.videoWidth),
          resizeHeight: toEven(video.videoHeight),
          trimStart: 0,
          trimEnd: video.duration,
          // Segments of another video would remove arbitrary parts of this one
          cutSegments: [],
          // Reset thumbnail time to start of new video
          thumbnailTime: 0,
        });

        toast.success(
          t('common.fileLoadedSuccess').replace('{name}', file.name)
        );
      };

      video.onerror = () => {
        URL.revokeObjectURL(url);
        setError(t('tool.videoStudio.failedToLoadVideo'));
      };

      video.src = url;
    },
    [t, updateState]
  );

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  // Toggle pipeline steps (thumbnail is not part of pipeline)
  const handleToggleStep = (stepId: 'trim' | 'cut' | 'crop' | 'resize') => {
    const key = `${stepId}Enabled` as keyof VideoStudioState;
    updateState({ [key]: !state[key] });
  };

  // Handle crop area change
  const handleCropAreaChange = (area: CropArea) => {
    updateState({ cropArea: area });
  };

  // Reset crop to full video
  const handleResetCrop = () => {
    if (videoMetadata) {
      updateState({
        cropArea: {
          x: 0,
          y: 0,
          width: videoMetadata.width,
          height: videoMetadata.height,
        },
      });
    }
  };

  // Reset entire pipeline settings (not the video)
  const handleResetPipeline = React.useCallback(() => {
    const resetValues: Partial<VideoStudioState> = {
      // Pipeline steps
      trimEnabled: DEFAULT_STATE.trimEnabled,
      cutEnabled: DEFAULT_STATE.cutEnabled,
      cropEnabled: DEFAULT_STATE.cropEnabled,
      resizeEnabled: DEFAULT_STATE.resizeEnabled,
      // Thumbnail settings (kept separate but reset anyway)
      thumbnailTime: DEFAULT_STATE.thumbnailTime,
      thumbnailFormat: DEFAULT_STATE.thumbnailFormat,
      // Trim settings
      trimStart: DEFAULT_STATE.trimStart,
      trimEnd: videoMetadata?.duration || DEFAULT_STATE.trimEnd,
      // Cut settings
      cutSegments: DEFAULT_STATE.cutSegments,
      // Crop settings
      cropArea: videoMetadata
        ? {
            x: 0,
            y: 0,
            width: videoMetadata.width,
            height: videoMetadata.height,
          }
        : DEFAULT_STATE.cropArea,
      // Resize settings
      resizeWidth: toEven(videoMetadata?.width || DEFAULT_STATE.resizeWidth),
      resizeHeight: toEven(videoMetadata?.height || DEFAULT_STATE.resizeHeight),
      resizeLockAspect: DEFAULT_STATE.resizeLockAspect,
      resizeMode: DEFAULT_STATE.resizeMode,
      // Export settings
      exportFormat: DEFAULT_STATE.exportFormat,
      qualityPreset: DEFAULT_STATE.qualityPreset,
      exportSuffix: DEFAULT_STATE.exportSuffix,
    };
    updateState(resetValues);
    toast.success(t('common.reset'));
  }, [videoMetadata, updateState, t]);

  // Handle cut segments change
  const handleCutSegmentsChange = (segments: CutSegment[]) => {
    updateState({ cutSegments: segments });
  };

  // Move the preview to a time chosen in one of the panels
  const [seekTo, setSeekTo] = React.useState<{ time: number } | null>(null);
  const handleSeek = (time: number) => setSeekTo({ time });

  // Extract thumbnail (separate from pipeline - outputs image)
  const handleExtractThumbnail = async () => {
    if (!videoFile || !videoMetadata) {
      toast.error(t('tool.videoStudio.noVideoLoaded'));
      return;
    }

    // Block if video export is in progress
    if (processingState.isProcessing) {
      toast.error(t('tool.videoStudio.exportInProgress'));
      return;
    }

    setIsExtractingThumbnail(true);
    setError(null);

    try {
      // Clamp thumbnail time to video duration
      const clampedTime = Math.min(
        Math.max(0, state.thumbnailTime),
        Math.max(0, videoMetadata.duration - 0.1) // Slightly before the end to ensure a frame exists
      );

      console.log(
        '[Thumbnail] Clamped time:',
        clampedTime,
        'from:',
        state.thumbnailTime,
        'duration:',
        videoMetadata.duration
      );

      const config: ThumbnailConfig = {
        time: clampedTime,
        format: state.thumbnailFormat,
        fileName: buildThumbnailFileName(),
      };

      const result = await extractThumbnail(videoFile, config, (progress) => {
        // Could update UI with progress if needed
        console.log('Thumbnail extraction progress:', progress);
      });

      if (result.success && result.blobs && result.blobs.length > 0) {
        // Set downloading flag to skip beforeunload handler during download
        isDownloadingRef.current = true;
        setIsExtractingThumbnail(false);
        downloadThumbnail(result.blobs[0], config.fileName);
        isDownloadingRef.current = false;
        toast.success(t('common.fileDownloadSuccess'));
      } else {
        throw new Error(
          result.error || t('tool.videoStudio.thumbnail.extractFailed')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('tool.videoStudio.thumbnail.extractFailed')
      );
      toast.error(t('tool.videoStudio.thumbnail.extractFailed'));
      setIsExtractingThumbnail(false);
    }
  };

  // Build thumbnail file name
  const buildThumbnailFileName = React.useCallback(() => {
    const baseName =
      videoMetadata?.fileName.replace(/\.[^/.]+$/, '') || 'video';
    const extension = getFileExtension(state.thumbnailFormat);
    const timeStr = `_${Math.floor(state.thumbnailTime)}s`;
    return `${baseName}_thumbnail${timeStr}${extension}`;
  }, [videoMetadata?.fileName, state.thumbnailFormat, state.thumbnailTime]);

  // Get localized progress message
  const getProgressMessage = React.useCallback(
    (progress: VideoProcessingProgress): string => {
      switch (progress.stage) {
        case 'loading-engine':
          return t('tool.videoStudio.loadingEngine');
        case 'preparing':
          return t('tool.videoStudio.preparing');
        case 'processing': {
          // Once FFmpeg reports times, the message ends with "0:15 / 1:00"
          const time = progress.message.split('Processing: ')[1];
          return time
            ? t('tool.videoStudio.processingTime').replace('{time}', time)
            : t('tool.videoStudio.processing');
        }
        case 'finalizing':
          return t('tool.videoStudio.finalizing');
        case 'complete':
          return t('tool.videoStudio.complete');
        case 'error':
          return progress.message;
        case 'cancelled':
          return t('tool.videoStudio.cancelled');
        default:
          return progress.message;
      }
    },
    [t]
  );

  // Export video using the processing pipeline
  const handleExport = React.useCallback(async () => {
    if (!videoFile || !videoMetadata) {
      toast.error(t('tool.videoStudio.noVideoLoaded'));
      return;
    }

    // Block if thumbnail extraction is in progress
    if (isExtractingThumbnail) {
      toast.error(t('tool.videoStudio.thumbnailInProgress'));
      return;
    }

    // Build pipeline configuration from current state
    const config: VideoPipelineConfig = {
      source: videoMetadata,
      trim: {
        enabled: state.trimEnabled,
        start: state.trimStart,
        end: state.trimEnd || videoMetadata.duration,
      },
      cut: {
        enabled: state.cutEnabled,
        segments: state.cutSegments,
      },
      crop: {
        enabled: state.cropEnabled,
        area: state.cropArea,
      },
      resize: {
        enabled: state.resizeEnabled,
        width: state.resizeWidth,
        height: state.resizeHeight,
        mode: state.resizeMode,
      },
      export: {
        format: state.exportFormat,
        qualityPreset: state.qualityPreset,
        fileName: buildOutputFileName(
          videoMetadata.fileName,
          state.exportSuffix,
          state.exportFormat
        ),
      },
    };

    // Less than one frame would remain
    if (
      state.cutEnabled &&
      getOutputDuration(config, videoMetadata.duration) < MIN_OUTPUT_SECONDS
    ) {
      setError(t('tool.videoStudio.cut.nothingLeft'));
      return;
    }

    // Reset cancelled state before starting new operation
    resetCancelledState();

    setProcessingState({
      isProcessing: true,
      progress: 0,
      stage: 'loading-engine',
      message: t('tool.videoStudio.loadingEngine'),
      error: null,
      canCancel: true,
    });
    setError(null);

    try {
      // Progress handler
      const handleProgress = (progress: VideoProcessingProgress) => {
        setProcessingState((prev) => ({
          ...prev,
          progress: progress.progress,
          stage: progress.stage,
          message: getProgressMessage(progress),
        }));
      };

      // Execute pipeline with video duration for accurate progress tracking
      const result = await executeVideoPipeline(
        videoFile,
        config,
        handleProgress,
        videoMetadata.duration
      );

      // Check if cancelled (toast is already shown in handleCancel)
      if (result.error === 'Operation cancelled') {
        return;
      }

      if (result.success && result.blobs && result.blobs.length > 0) {
        // Set downloading flag BEFORE download to skip beforeunload handler
        // The download link.click() triggers beforeunload, but we want to allow it
        isDownloadingRef.current = true;
        setProcessingState(INITIAL_PROCESSING_STATE);
        downloadResult(result.blobs[0], config.export.fileName);
        isDownloadingRef.current = false;
        toast.success(t('common.fileDownloadSuccess'));
      } else {
        throw new Error(result.error || t('tool.videoStudio.exportFailed'));
      }
    } catch (err) {
      // Ignore cancelled errors
      const errorMessage =
        err instanceof Error ? err.message : t('tool.videoStudio.exportFailed');
      if (errorMessage === 'Operation cancelled' || wasCancelled()) {
        console.log('[Export] Operation was cancelled, not showing error');
        setProcessingState(INITIAL_PROCESSING_STATE);
        return;
      }
      setError(errorMessage);
      setProcessingState({
        ...INITIAL_PROCESSING_STATE,
        stage: 'error',
        error: errorMessage,
      });
      toast.error(t('tool.videoStudio.exportFailed'));
    }
  }, [
    videoFile,
    videoMetadata,
    isExtractingThumbnail,
    state,
    getProgressMessage,
    t,
  ]);

  // Show cancel confirmation modal
  const handleShowCancelConfirm = React.useCallback(() => {
    setCancelConfirmModalOpen(true);
  }, []);

  // Actually cancel processing (after confirmation)
  const handleConfirmCancel = React.useCallback(() => {
    // Close modal first
    setCancelConfirmModalOpen(false);

    // Actually cancel FFmpeg operation
    cancelFFmpeg();

    setProcessingState((prev) => ({
      ...prev,
      isProcessing: false,
      stage: 'cancelled',
      message: t('tool.videoStudio.cancelled'),
    }));
    toast.info(t('tool.videoStudio.processingCancelled'));
  }, [t]);

  // Close cancel confirmation modal without cancelling
  const handleCancelConfirmClose = React.useCallback(() => {
    setCancelConfirmModalOpen(false);
  }, []);

  // Reset all
  const handleReset = () => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoFile(null);
    setVideoUrl(null);
    setVideoMetadata(null);
    setError(null);
    setProcessingState(INITIAL_PROCESSING_STATE);
    resetState();
  };

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + O: Open file
      if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        const input =
          document.getElementById('video-studio-file-input') ??
          document.getElementById('video-studio-replace-input');
        input?.click();
        return;
      }

      // Cmd/Ctrl + Enter: Export
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (
          videoFile &&
          videoMetadata &&
          !processingState.isProcessing &&
          !isExtractingThumbnail
        ) {
          handleExport();
        }
        return;
      }

      // Cmd/Ctrl + Shift + R: Reset pipeline
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleResetPipeline();
        return;
      }

      // Esc: Close the preset modal or show cancel confirmation.
      // The confirmation dialogs handle the key themselves and mark it as used.
      if (e.key === 'Escape' && !e.defaultPrevented) {
        if (presetModalOpen) {
          e.preventDefault();
          setPresetModalOpen(false);
          return;
        }
        // If processing, show cancel confirmation modal
        if (processingState.isProcessing) {
          e.preventDefault();
          handleShowCancelConfirm();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    videoFile,
    videoMetadata,
    processingState.isProcessing,
    isExtractingThumbnail,
    presetModalOpen,
    handleResetPipeline,
    handleShowCancelConfirm,
    handleExport,
  ]);

  // Get current settings for preset (excluding thumbnail - separate action)
  const getCurrentSettings = React.useCallback(
    (): VideoPipelinePreset['settings'] => ({
      trimEnabled: state.trimEnabled,
      cutEnabled: state.cutEnabled,
      cropEnabled: state.cropEnabled,
      resizeEnabled: state.resizeEnabled,
      resizeWidth: state.resizeWidth,
      resizeHeight: state.resizeHeight,
      resizeLockAspect: state.resizeLockAspect,
      resizeMode: state.resizeMode,
      exportFormat: state.exportFormat,
      qualityPreset: state.qualityPreset,
      exportSuffix: state.exportSuffix,
    }),
    [state]
  );

  // Handle preset selection (load preset)
  const handleSelectPreset = (preset: VideoPipelinePreset) => {
    updateState({
      trimEnabled: preset.settings.trimEnabled,
      cutEnabled: preset.settings.cutEnabled,
      cropEnabled: preset.settings.cropEnabled,
      resizeEnabled: preset.settings.resizeEnabled,
      resizeWidth: preset.settings.resizeWidth,
      resizeHeight: preset.settings.resizeHeight,
      resizeLockAspect: preset.settings.resizeLockAspect,
      resizeMode: preset.settings.resizeMode,
      exportFormat: preset.settings.exportFormat,
      qualityPreset: preset.settings.qualityPreset,
      exportSuffix: preset.settings.exportSuffix,
    });
  };

  return (
    <div className="flex flex-col min-h-full lg:h-full">
      <div className="p-4 md:p-6 border-b border-gray-200 dark:border-gray-700">
        <ToolHeader
          title={t('tool.videoStudio.title')}
          description={t('tool.videoStudio.description')}
          onReset={handleReset}
          onShare={handleShare}
          beta
        />
      </div>

      {error && (
        <div className="px-4 md:px-6 pt-4">
          <ErrorBanner message={error} />
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 lg:overflow-hidden">
        {/* Preview Area */}
        <div className="flex-1 p-4 md:p-6 overflow-auto space-y-4">
          <VideoPreview
            videoUrl={videoUrl}
            metadata={videoMetadata}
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
            onFileSelect={handleFileSelect}
            onCropAreaChange={
              state.cropEnabled ? handleCropAreaChange : undefined
            }
            t={t}
          />

          {/* Thumbnail Extraction - Separate from Pipeline */}
          <ThumbnailPanel
            thumbnailTime={state.thumbnailTime}
            thumbnailFormat={state.thumbnailFormat}
            videoDuration={videoMetadata?.duration || 0}
            hasVideo={!!videoUrl}
            isExtracting={isExtractingThumbnail}
            onTimeChange={(time) => updateState({ thumbnailTime: time })}
            onFormatChange={(format) =>
              updateState({ thumbnailFormat: format })
            }
            onSeekTo={handleSeek}
            onExtract={handleExtractThumbnail}
            t={t}
          />

          {/* Bug Report Link */}
          <div className="flex justify-center mt-2">
            <a
              href="https://github.com/uyu423/yowu-devtools/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
            >
              <span>{t('sidebar.reportBug')}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>

          {/* Adsense */}
          <GoogleAdsenseBlock />
        </div>

        {/* Pipeline Panel */}
        <div className="w-full lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-y-auto">
          <PipelinePanel
            state={state}
            hasVideo={!!videoUrl}
            processingState={processingState}
            onToggleStep={handleToggleStep}
            onResetPipeline={handleResetPipeline}
            onExport={handleExport}
            onCancel={handleShowCancelConfirm}
            onOpenPresets={() => setPresetModalOpen(true)}
            t={t}
          >
            {/* Trim Panel */}
            <TrimPanel
              data-step="trim"
              trimStart={state.trimStart}
              trimEnd={state.trimEnd || videoMetadata?.duration || 60}
              videoDuration={videoMetadata?.duration || 60}
              onStartChange={(start) => updateState({ trimStart: start })}
              onEndChange={(end) => updateState({ trimEnd: end })}
              onSeekTo={handleSeek}
              t={t}
              disabled={!state.trimEnabled}
            />

            {/* Cut Panel */}
            <CutPanel
              data-step="cut"
              cutSegments={state.cutSegments}
              videoDuration={videoMetadata?.duration || 60}
              onSegmentsChange={handleCutSegmentsChange}
              onSeekTo={handleSeek}
              t={t}
              disabled={!state.cutEnabled}
            />

            {/* Crop Panel */}
            <CropPanel
              data-step="crop"
              cropArea={state.cropArea}
              videoWidth={videoMetadata?.width || 1920}
              videoHeight={videoMetadata?.height || 1080}
              onCropAreaChange={handleCropAreaChange}
              onResetCrop={handleResetCrop}
              t={t}
              disabled={!state.cropEnabled}
            />

            {/* Resize Panel */}
            <ResizePanel
              data-step="resize"
              width={state.resizeWidth}
              height={state.resizeHeight}
              lockAspect={state.resizeLockAspect}
              mode={state.resizeMode}
              originalWidth={videoMetadata?.width || 1920}
              originalHeight={videoMetadata?.height || 1080}
              onWidthChange={(width) => updateState({ resizeWidth: width })}
              onHeightChange={(height) => updateState({ resizeHeight: height })}
              onLockAspectChange={(locked) =>
                updateState({ resizeLockAspect: locked })
              }
              onModeChange={(mode) => updateState({ resizeMode: mode })}
              t={t}
              disabled={!state.resizeEnabled}
            />

            {/* Export Panel - always enabled */}
            <ExportPanel
              data-step="export"
              format={state.exportFormat}
              qualityPreset={state.qualityPreset}
              suffix={state.exportSuffix}
              originalFileName={videoMetadata?.fileName || 'video'}
              onFormatChange={(format) => updateState({ exportFormat: format })}
              onQualityPresetChange={(preset) =>
                updateState({ qualityPreset: preset })
              }
              onSuffixChange={(suffix) => updateState({ exportSuffix: suffix })}
              t={t}
            />
          </PipelinePanel>
        </div>
      </div>

      <ShareModal {...shareModalProps} />

      <PipelinePresetModal
        isOpen={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        presets={presets}
        onSelect={handleSelectPreset}
        onAddPreset={addPreset}
        onRemovePreset={removePreset}
        onClearAll={clearAllPresets}
        onExport={exportPresets}
        onImport={importPresets}
        getCurrentSettings={getCurrentSettings}
        t={t}
      />

      <LeaveConfirmModal
        isOpen={leaveModalOpen}
        onConfirm={handleLeaveConfirm}
        onCancel={handleLeaveCancel}
        t={t}
      />

      <CancelConfirmModal
        isOpen={cancelConfirmModalOpen}
        onConfirm={handleConfirmCancel}
        onCancel={handleCancelConfirmClose}
        t={t}
      />
    </div>
  );
};

export const videoStudioTool: ToolDefinition<VideoStudioState> = {
  id: 'video-studio',
  title: 'Video Studio',
  description: 'Trim, cut, crop, resize, and convert videos',
  path: '/video-studio',
  icon: Video,
  keywords: [
    'video',
    'trim',
    'cut',
    'crop',
    'resize',
    'convert',
    'mp4',
    'webm',
    'editor',
    'thumbnail',
    'ffmpeg',
    'compress',
  ],
  category: 'Media',
  beta: true,
  defaultState: DEFAULT_STATE,
  Component: VideoStudioTool,
};
