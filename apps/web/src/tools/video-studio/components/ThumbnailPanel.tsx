import type { ReactNode } from 'react';
import { Download, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Disclosure } from '@/components/ui/Disclosure';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Slider } from '@/components/ui/Slider';
import { useI18n } from '@/hooks/useI18nHooks';
import { FORMATS } from '../formats';
import { formatTime } from '../time';
import type { VideoStudioState } from '../types';
import { TimeField } from './TimeField';

const THUMBNAIL_FORMATS = ['png', 'jpeg', 'webp'] as const;
/** Parts of the length of the video */
const QUICK_CHOICES = [0, 0.25, 0.5, 0.75, 1];

type ThumbnailState = Pick<
  VideoStudioState,
  'thumbnailTime' | 'thumbnailFormat'
>;

interface ThumbnailPanelProps {
  settings: ThumbnailState;
  /** Length of the open video in seconds, null without one */
  duration: number | null;
  /** Null unless an extraction is running */
  progress: { label: string; value: number } | null;
  onChange: (change: Partial<ThumbnailState>) => void;
  /** Shows this time in the preview */
  onSeek: (time: number) => void;
  onExtract: () => void;
  onStop: () => void;
  /** `ErrorBanner` of the last extraction */
  error: ReactNode;
}

/** Saves one frame as an image. The steps of the export do not change it. */
export function ThumbnailPanel({
  settings,
  duration,
  progress,
  onChange,
  onSeek,
  onExtract,
  onStop,
  error,
}: ThumbnailPanelProps) {
  const { t } = useI18n();
  const { thumbnailTime, thumbnailFormat } = settings;
  const length = duration ?? 0;
  const disabled = duration === null;

  const getChoiceLabel = (part: number) => {
    if (part === 0) return t('tool.videoStudio.thumbnail.start');
    if (part === 1) return t('tool.videoStudio.thumbnail.end');
    return `${part * 100}%`;
  };

  return (
    <Disclosure
      title={t('tool.videoStudio.thumbnail.title')}
      headingLevel={2}
      contentClassName="space-y-4 text-sm"
    >
      <p className="text-muted">
        {t('tool.videoStudio.thumbnail.description')}
      </p>
      <div className="space-y-1">
        <TimeField
          label={t('tool.videoStudio.thumbnail.extractAt')}
          help={t('tool.videoStudio.thumbnail.timeTooltip')}
          value={thumbnailTime}
          min={0}
          max={length}
          disabled={disabled}
          onChange={(time) => onChange({ thumbnailTime: time })}
          onSeek={onSeek}
        />
        <Slider
          label={t('tool.videoStudio.thumbnail.extractAt')}
          min={0}
          max={length || 1}
          step={0.1}
          value={thumbnailTime}
          formatValue={formatTime}
          disabled={disabled}
          onDrag={onSeek}
          onChange={(time) => onChange({ thumbnailTime: time })}
        />
      </div>
      <div
        role="group"
        aria-label={t('tool.videoStudio.thumbnail.quickSelect')}
        className="flex flex-wrap gap-2"
      >
        {QUICK_CHOICES.map((part) => (
          <Button
            key={part}
            size="sm"
            disabled={disabled}
            onClick={() => {
              onChange({ thumbnailTime: length * part });
              onSeek(length * part);
            }}
          >
            {getChoiceLabel(part)}
          </Button>
        ))}
      </div>
      <div className="space-y-1">
        <p className="font-medium">{t('tool.videoStudio.thumbnail.format')}</p>
        <SegmentedControl
          label={t('tool.videoStudio.thumbnail.format')}
          size="sm"
          value={thumbnailFormat}
          onChange={(format) => onChange({ thumbnailFormat: format })}
          options={THUMBNAIL_FORMATS.map((format) => ({
            value: format,
            label: FORMATS[format].label,
          }))}
        />
      </div>
      {progress && <ProgressBar {...progress} />}
      {error}
      {/* One element for both, so that it keeps the focus */}
      <Button
        variant={progress ? 'danger' : 'secondary'}
        icon={progress ? Square : Download}
        onClick={progress ? onStop : onExtract}
      >
        {progress
          ? t('common.request.stop')
          : t('tool.videoStudio.thumbnail.extractButton')}
      </Button>
    </Disclosure>
  );
}
