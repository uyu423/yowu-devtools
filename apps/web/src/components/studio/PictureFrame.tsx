import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { isSideways, type Orientation } from './cropArea';

interface PictureFrameProps {
  /** The image or video first, then what lies on top of it, such as `CropOverlay` */
  children: ReactNode;
  orientation?: Orientation;
}

/**
 * Shows a picture as large as it fits, turned and flipped. The height is always the
 * same, so that nothing below it moves.
 */
export function PictureFrame({ children, orientation }: PictureFrameProps) {
  const transform = orientation && [
    orientation.rotation > 0 && `rotate(${orientation.rotation}deg)`,
    // CSS applies the last function first: flip, then turn, like the export
    orientation.flipHorizontal && 'scaleX(-1)',
    orientation.flipVertical && 'scaleY(-1)',
  ];
  return (
    // The padding leaves room for handles at the edges of the picture
    <div className="flex h-[max(16rem,45dvh)] items-center justify-center overflow-hidden rounded-md bg-surface-muted p-3 [container-type:size]">
      <div
        className={cn(
          'relative shrink-0 *:first:block',
          orientation && isSideways(orientation)
            ? '*:first:max-h-[100cqw] *:first:max-w-[100cqh]'
            : '*:first:max-h-[100cqh] *:first:max-w-[100cqw]'
        )}
        style={{ transform: transform?.filter(Boolean).join(' ') || undefined }}
      >
        {children}
      </div>
    </div>
  );
}
