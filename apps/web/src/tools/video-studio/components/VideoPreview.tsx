import { useState, type ReactNode, type RefObject } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { PictureFrame } from '@/components/studio/PictureFrame';
import { IconButton } from '@/components/ui/IconButton';
import { Slider } from '@/components/ui/Slider';
import { useI18n } from '@/hooks/useI18nHooks';
import type { TimeRange } from '../processing/timeline';
import { formatTime } from '../time';

interface VideoPreviewProps {
  url: string;
  /** In seconds */
  duration: number;
  /** The part that trimming keeps, null if it is off */
  trimRange: TimeRange | null;
  /** The parent moves the preview by setting its `currentTime` */
  videoRef: RefObject<HTMLVideoElement | null>;
  /** `CropOverlay` */
  children?: ReactNode;
}

/** Player for the open video. It needs the URL as `key`. */
export function VideoPreview({
  url,
  duration,
  trimRange,
  videoRef,
  children,
}: VideoPreviewProps) {
  const { t } = useI18n();
  // What the video says about itself, whoever has started or moved it
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const togglePlaying = () => {
    if (isPlaying) videoRef.current?.pause();
    // Rejected if it is paused before it has started
    else videoRef.current?.play().catch(() => {});
  };
  const seek = (time: number) => {
    if (videoRef.current) videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  return (
    <div className="space-y-2">
      <PictureFrame>
        <video
          ref={videoRef}
          src={url}
          muted={isMuted}
          playsInline
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onTimeUpdate={(event) =>
            setCurrentTime(event.currentTarget.currentTime)
          }
          onClick={togglePlaying}
        />
        {children}
      </PictureFrame>
      <div>
        <Slider
          label={t('tool.videoStudio.position')}
          min={0}
          max={duration}
          step={0.01}
          keyStep={1}
          value={currentTime}
          formatValue={formatTime}
          onDrag={seek}
          onChange={seek}
        />
        {trimRange && (
          // The margin is half of the thumb of the slider
          <div aria-hidden className="mx-2 h-1 rounded-full bg-surface-hover">
            <div
              data-testid="trim-range"
              className="h-full rounded-full bg-accent"
              style={{
                marginLeft: `${(trimRange.start / duration) * 100}%`,
                width: `${((trimRange.end - trimRange.start) / duration) * 100}%`,
              }}
            />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <IconButton
          icon={isPlaying ? Pause : Play}
          label={t(`tool.videoStudio.${isPlaying ? 'pause' : 'play'}`)}
          onClick={togglePlaying}
        />
        <IconButton
          icon={isMuted ? VolumeX : Volume2}
          label={t(`tool.videoStudio.${isMuted ? 'unmute' : 'mute'}`)}
          onClick={() => setIsMuted(!isMuted)}
        />
        <span className="ml-auto font-mono text-sm">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>
    </div>
  );
}
