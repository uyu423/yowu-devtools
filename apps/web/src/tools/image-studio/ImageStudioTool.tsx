import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Copy, Crop, Download, Maximize2, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { getRatio } from '@/components/studio/cropArea';
import { CropOverlay } from '@/components/studio/CropOverlay';
import { CropSettings } from '@/components/studio/CropSettings';
import { MediaPanel } from '@/components/studio/MediaPanel';
import { PictureFrame } from '@/components/studio/PictureFrame';
import { pickSettings } from '@/components/studio/pipelinePreset';
import { PipelinePresetDialog } from '@/components/studio/PipelinePresetDialog';
import { PipelineStep } from '@/components/studio/PipelineStep';
import { ResizeSettings } from '@/components/studio/ResizeSettings';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { StudioPanel } from '@/components/studio/StudioPanel';
import { useStudioShortcuts } from '@/components/studio/useStudioShortcuts';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Tooltip } from '@/components/ui/Tooltip';
import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';
import { useI18n } from '@/hooks/useI18nHooks';
import { useMediaFile } from '@/hooks/useMediaFile';
import { useToolSetup } from '@/hooks/useToolSetup';
import { downloadFile } from '@/lib/download';
import { formatFileSize } from '@/lib/format';
import { getRunShortcut, isMac } from '@/lib/platform';
import { ExportSettings } from './components/ExportSettings';
import { RotateSettings } from './components/RotateSettings';
import {
  ASPECT_RATIOS,
  INPUT_TYPES,
  MAX_FILE_SIZE,
  MAX_SIZE,
  RESIZE_PRESETS,
  RESIZE_QUALITIES,
} from './constants';
import { buildOutputFileName, detectExportFormats } from './formats';
import { usePipelinePresets } from './hooks/usePipelinePresets';
import type { ImageErrorCode } from './processing/ImageError';
import { loadImage } from './processing/loadImage';
import { processImage } from './processing/processImage';
import {
  DEFAULT_STATE,
  getImageSettings,
  getSteps,
  PIPELINE_KEYS,
  shareStateFilter,
  type PipelineSettings,
} from './state';
import type { ImageStudioState } from './types';

/** Assumed until an image is open */
const NO_IMAGE = { width: 1920, height: 1080 };

/** Steps that can be switched on, in the order in which they run */
const STEPS = ['crop', 'rotate', 'resize'] as const;

/** What the user can do about an error */
const ERROR_HINTS: Record<ImageErrorCode, string> = {
  loadFailed: 'tool.imageStudio.failedToLoadImage',
  canvasFailed: 'tool.imageStudio.tooLarge',
  encodeFailed: 'tool.imageStudio.tooLarge',
};

const readImage = async (url: string) => {
  const { width, height } = await loadImage(url);
  return { width, height };
};

/** The user copies text and not the image */
const isCopyingText = () =>
  document.activeElement instanceof HTMLInputElement ||
  document.activeElement instanceof HTMLTextAreaElement ||
  Boolean(window.getSelection()?.toString());

interface ToolError {
  /** The action that failed. The error is shown next to it. */
  source: 'file' | 'export';
  message: string;
  details?: string;
  technicalDetails?: string;
}

export function ImageStudioTool() {
  const { locale } = useI18n();
  const {
    state: storedState,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<ImageStudioState>(
    'image-studio',
    'imageStudio',
    DEFAULT_STATE,
    { shareStateFilter }
  );
  const [formats] = useState(detectExportFormats);
  // Not stored: the choice stays saved for a browser that can write the format
  const state = formats.includes(storedState.exportFormat)
    ? storedState
    : { ...storedState, exportFormat: 'png' as const };

  const { media, open, close } = useMediaFile(readImage);
  const {
    presets,
    addPreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  } = usePipelinePresets();
  const [error, setError] = useState<ToolError | null>(null);
  const [running, setRunning] = useState<'export' | 'copy' | null>(null);
  const [arePresetsOpen, setArePresetsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const size = media?.info ?? NO_IMAGE;
  const cropArea = media && state.cropArea;
  const orientation = state.rotateEnabled ? state : undefined;

  const openFile = async (file: File) => {
    const fail = (key: string) =>
      setError({ source: 'file', message: t(`tool.imageStudio.${key}`) });
    if (!INPUT_TYPES.includes(file.type)) return fail('unsupportedFormat');
    if (file.size > MAX_FILE_SIZE) return fail('fileTooLarge');
    setError(null);
    try {
      const opened = await open(file);
      if (!opened) return;
      updateState(getImageSettings(opened));
      toast.success(
        t('common.fileLoadedSuccess').replace('{name}', () => file.name)
      );
    } catch {
      fail('failedToLoadImage');
    }
  };

  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const image = Array.from(event.clipboardData?.items ?? [])
      .find((item) => item.type.startsWith('image/'))
      ?.getAsFile();
    if (image) openFile(image);
  });
  useEffect(() => {
    const listener = (event: ClipboardEvent) => handlePaste(event);
    document.addEventListener('paste', listener);
    return () => document.removeEventListener('paste', listener);
  }, []);

  const resetPipeline = () => {
    updateState({
      ...DEFAULT_STATE,
      ...(media && getImageSettings(media.info)),
    });
    toast.success(t('common.reset'));
  };

  const resetTool = () => {
    close();
    setError(null);
    resetState();
  };

  /** Runs one action at a time and hands over the result */
  const runPipeline = async (
    action: 'export' | 'copy',
    output: { format: ImageStudioState['exportFormat']; quality: number },
    failure: string,
    onDone: (blob: Blob, fileName: string) => void | Promise<void>
  ) => {
    if (running) return;
    if (!media) {
      setError({
        source: 'export',
        message: t('tool.imageStudio.imageMissing'),
      });
      return;
    }
    const { file, url } = media;
    setRunning(action);
    setError(null);
    const fail = (detail: string, hint?: string) =>
      setError({
        source: 'export',
        message: t(failure),
        details: hint && t(hint),
        technicalDetails: detail,
      });
    const result = await processImage(url, {
      ...getSteps(state),
      export: output,
    });
    try {
      if (result.success) await onDone(result.blob, file.name);
      else fail(result.detail, ERROR_HINTS[result.code]);
    } catch (reason) {
      // The browser refuses access to the clipboard
      fail(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setRunning(null);
    }
  };

  const handleExport = () =>
    runPipeline(
      'export',
      { format: state.exportFormat, quality: state.exportQuality },
      'tool.imageStudio.exportFailed',
      (blob, fileName) => {
        downloadFile(
          blob,
          buildOutputFileName(fileName, state.exportSuffix, state.exportFormat)
        );
        toast.success(t('common.fileDownloadSuccess'));
      }
    );
  const handleCopy = () =>
    runPipeline(
      'copy',
      // The only format that every browser accepts in the clipboard
      { format: 'png', quality: 100 },
      'tool.imageStudio.copyFailed',
      async (blob) => {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        toast.success(t('tool.imageStudio.copiedToClipboard'));
      }
    );

  useStudioShortcuts({
    onOpen: () => inputRef.current?.click(),
    onRun: handleExport,
    onReset: resetPipeline,
  });
  useGlobalKeyDown((event) => {
    if ((!event.metaKey && !event.ctrlKey) || event.key !== 'c') return;
    if (!media || running || isCopyingText()) return;
    event.preventDefault();
    handleCopy();
  });

  const renderError = (source: ToolError['source']) => {
    if (error?.source !== source) return null;
    const { message, details, technicalDetails } = error;
    return <ErrorBanner {...{ message, details, technicalDetails }} />;
  };
  const getStepProps = (step: (typeof STEPS)[number]) => ({
    number: STEPS.indexOf(step) + 1,
    title: t(`tool.imageStudio.${step}.title`),
    isEnabled: state[`${step}Enabled`],
    onToggle: (isEnabled: boolean) =>
      updateState({ [`${step}Enabled`]: isEnabled }),
  });
  const getStepNames = (settings: PipelineSettings) =>
    STEPS.filter((step) => settings[`${step}Enabled`]).map((step) =>
      t(`tool.imageStudio.${step}.title`)
    );

  const settings = (
    <StudioPanel
      stepCount={getStepNames(state).length}
      onReset={resetPipeline}
      onOpenPresets={() => setArePresetsOpen(true)}
      footer={
        <>
          {renderError('export')}
          <div className="flex flex-wrap gap-2">
            <Tooltip content={getRunShortcut()} className="flex-1">
              <Button
                variant="primary"
                icon={Download}
                isLoading={running === 'export'}
                onClick={handleExport}
                className="w-full"
              >
                {t('common.studio.runExport')}
              </Button>
            </Tooltip>
            <Tooltip content={isMac() ? '⌘C' : 'Ctrl+C'} className="flex-1">
              <Button
                icon={Copy}
                isLoading={running === 'copy'}
                onClick={handleCopy}
                className="w-full"
              >
                {t('tool.imageStudio.copyToClipboard')}
              </Button>
            </Tooltip>
          </div>
        </>
      }
    >
      <PipelineStep icon={Crop} {...getStepProps('crop')}>
        <CropSettings
          ratios={ASPECT_RATIOS}
          ratio={state.cropAspectRatio}
          customRatio={state.cropCustomRatio}
          area={cropArea}
          source={size}
          onChange={({ ratio, customRatio, area }) =>
            updateState({
              ...(ratio && { cropAspectRatio: ratio }),
              ...(customRatio && { cropCustomRatio: customRatio }),
              ...(area && { cropArea: area }),
            })
          }
        />
      </PipelineStep>
      <PipelineStep icon={RotateCw} {...getStepProps('rotate')}>
        <RotateSettings settings={state} onChange={updateState} />
      </PipelineStep>
      <PipelineStep icon={Maximize2} {...getStepProps('resize')}>
        <ResizeSettings
          settings={state}
          onChange={updateState}
          source={size}
          max={MAX_SIZE}
          presets={RESIZE_PRESETS}
        >
          <div className="space-y-1">
            <p className="text-sm font-medium">
              {t('tool.imageStudio.resize.quality')}
            </p>
            <SegmentedControl
              label={t('tool.imageStudio.resize.quality')}
              size="sm"
              value={state.resizeQuality}
              onChange={(resizeQuality) => updateState({ resizeQuality })}
              options={RESIZE_QUALITIES.map((quality) => ({
                value: quality,
                label: t(`common.quality.${quality}`),
              }))}
            />
            <p className="text-xs text-muted">
              {t('tool.imageStudio.resize.qualityTooltip')}
            </p>
          </div>
        </ResizeSettings>
      </PipelineStep>
      <PipelineStep
        number={STEPS.length + 1}
        icon={Download}
        title={t('tool.imageStudio.export.title')}
      >
        <ExportSettings
          settings={state}
          formats={formats}
          fileName={media?.file.name ?? 'image'}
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
            title={t('tool.imageStudio.title')}
            description={t('tool.imageStudio.description')}
            onReset={resetTool}
            onShare={handleShare}
          />
        }
        panel={settings}
      >
        {renderError('file')}
        <MediaPanel
          accept="image/*"
          dropText={t('tool.imageStudio.dropImageHere')}
          hints={[
            t('tool.imageStudio.supportedFormats'),
            t('tool.imageStudio.pasteFromClipboard'),
          ]}
          replaceText={t('tool.imageStudio.dropToReplace')}
          file={
            media && {
              name: media.file.name,
              details: `${size.width} × ${size.height}, ${formatFileSize(media.file.size, locale)}`,
            }
          }
          onFile={openFile}
          inputRef={inputRef}
        >
          {media && (
            <PictureFrame orientation={orientation}>
              <img src={media.url} alt={media.file.name} />
              {state.cropEnabled && cropArea && (
                <CropOverlay
                  area={cropArea}
                  source={size}
                  ratio={getRatio(state.cropAspectRatio, state.cropCustomRatio)}
                  orientation={orientation}
                  onChange={(area) => updateState({ cropArea: area })}
                />
              )}
            </PictureFrame>
          )}
        </MediaPanel>
      </StudioLayout>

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
    </>
  );
}
