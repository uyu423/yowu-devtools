import { useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatTime } from '../time';
import type { CutSegment } from '../types';
import { TimeField } from './TimeField';

/** Shortest segment: one unit of the text of a time */
const MIN_LENGTH = 0.01;
/** Length of a new segment in seconds */
const NEW_LENGTH = 10;

interface CutSettingsProps {
  segments: CutSegment[];
  /** Length of the video in seconds */
  duration: number;
  onChange: (segments: CutSegment[]) => void;
  /** Shows this time in the preview */
  onSeek: (time: number) => void;
}

export function CutSettings({
  segments,
  duration,
  onChange,
  onSeek,
}: CutSettingsProps) {
  const { t } = useI18n();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const addSegment = () =>
    onChange([
      ...segments,
      {
        id: `segment-${Date.now()}`,
        start: 0,
        end: Math.min(NEW_LENGTH, duration),
      },
    ]);
  const changeSegment = (id: string, change: Partial<CutSegment>) =>
    onChange(
      segments.map((segment) =>
        segment.id === id ? { ...segment, ...change } : segment
      )
    );
  const removeSegment = (id: string) => {
    onChange(segments.filter((segment) => segment.id !== id));
    // Its button is gone
    addButtonRef.current?.focus();
  };

  return (
    <>
      <p className="text-sm font-medium">
        {t('tool.videoStudio.cut.segmentsToRemove')}
      </p>
      {segments.length === 0 && (
        <p className="text-sm text-muted">
          {t('tool.videoStudio.cut.noSegments')}
        </p>
      )}
      {segments.map(({ id, start, end }, index) => {
        const name = t('tool.videoStudio.cut.segment').replace(
          '{number}',
          String(index + 1)
        );
        return (
          <div
            key={id}
            role="group"
            aria-label={name}
            className="space-y-2 border-t border-line pt-3"
          >
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{name}</span>
              <span className="text-muted">
                {t('tool.videoStudio.cut.length').replace(
                  '{time}',
                  formatTime(Math.max(0, end - start))
                )}
              </span>
              <IconButton
                icon={Trash2}
                size="sm"
                label={t('tool.videoStudio.cut.removeSegment').replace(
                  '{number}',
                  String(index + 1)
                )}
                onClick={() => removeSegment(id)}
                className="ml-auto"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TimeField
                label={t('tool.videoStudio.trim.startTime')}
                value={start}
                min={0}
                max={Math.max(0, end - MIN_LENGTH)}
                onChange={(time) => changeSegment(id, { start: time })}
                onSeek={onSeek}
              />
              <TimeField
                label={t('tool.videoStudio.trim.endTime')}
                value={end}
                min={start + MIN_LENGTH}
                max={duration}
                onChange={(time) => changeSegment(id, { end: time })}
                onSeek={onSeek}
              />
            </div>
          </div>
        );
      })}
      <Button ref={addButtonRef} size="sm" icon={Plus} onClick={addSegment}>
        {t('tool.videoStudio.cut.addSegment')}
      </Button>
    </>
  );
}
