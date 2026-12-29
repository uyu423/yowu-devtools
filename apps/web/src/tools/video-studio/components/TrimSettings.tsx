import { Button } from '@/components/ui/Button';
import { Slider } from '@/components/ui/Slider';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatTime } from '../time';
import type { VideoStudioState } from '../types';
import { TimeField } from './TimeField';

/** Shortest range that the fields allow: one unit of their text */
const MIN_RANGE = 0.01;
const QUICK_SECONDS = 30;

interface TrimSettingsProps {
  /** In seconds, like all times here */
  start: number;
  end: number;
  duration: number;
  onChange: (
    change: Partial<Pick<VideoStudioState, 'trimStart' | 'trimEnd'>>
  ) => void;
  /** Shows this time in the preview */
  onSeek: (time: number) => void;
}

export function TrimSettings({
  start,
  end,
  duration,
  onChange,
  onSeek,
}: TrimSettingsProps) {
  const { t } = useI18n();
  const ends = [
    {
      key: 'trimStart',
      label: t('tool.videoStudio.trim.startTime'),
      help: t('tool.videoStudio.trim.startTooltip'),
      value: start,
      min: 0,
      max: Math.max(0, end - MIN_RANGE),
    },
    {
      key: 'trimEnd',
      label: t('tool.videoStudio.trim.endTime'),
      help: t('tool.videoStudio.trim.endTooltip'),
      value: end,
      min: start + MIN_RANGE,
      max: duration,
    },
  ] as const;

  return (
    <>
      {ends.map(({ key, label, help, value, min, max }) => {
        // The sliders have the same scale, so they stop at each other here
        const limit = (time: number) => Math.min(max, Math.max(min, time));
        return (
          <div key={key} className="space-y-1">
            <TimeField
              label={label}
              help={help}
              value={value}
              min={min}
              max={max}
              onChange={(time) => onChange({ [key]: time })}
              onSeek={onSeek}
            />
            <Slider
              label={label}
              min={0}
              max={duration}
              step={0.1}
              value={value}
              formatValue={formatTime}
              onDrag={(time) => onSeek(limit(time))}
              onChange={(time) => onChange({ [key]: limit(time) })}
            />
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => onChange({ trimStart: 0, trimEnd: duration })}
        >
          {t('tool.videoStudio.trim.selectAll')}
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onChange({
              trimStart: 0,
              trimEnd: Math.min(QUICK_SECONDS, duration),
            })
          }
        >
          {t('tool.videoStudio.trim.first30s')}
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onChange({
              trimStart: Math.max(0, duration - QUICK_SECONDS),
              trimEnd: duration,
            })
          }
        >
          {t('tool.videoStudio.trim.last30s')}
        </Button>
      </div>
    </>
  );
}
