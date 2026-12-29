import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import {
  getScale,
  getShownCorner,
  moveArea,
  resizeArea,
  toPictureDelta,
  type Corner,
  type CropArea,
  type Orientation,
  type Size,
} from './cropArea';

const UPRIGHT: Orientation = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
};
const CORNERS: Corner[] = ['nw', 'ne', 'sw', 'se'];
const CORNER_POSITIONS: Record<Corner, string> = {
  nw: 'left-0 top-0',
  ne: 'left-full top-0',
  sw: 'left-0 top-full',
  se: 'left-full top-full',
};
/** By the corner where the handle is on the screen */
const CORNER_CURSORS: Record<Corner, string> = {
  nw: 'cursor-nwse-resize',
  ne: 'cursor-nesw-resize',
  sw: 'cursor-nesw-resize',
  se: 'cursor-nwse-resize',
};
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The picture can have any colour, so the ring has two */
const RING = 'outline-hidden focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2';

const percent = (part: number, total: number) => `${(part / total) * 100}%`;
const formatSize = ({ width, height }: Size) =>
  `${Math.round(width)} × ${Math.round(height)}`;

type Handle = Corner | 'move';

interface Drag {
  handle: Handle;
  x: number;
  y: number;
  scale: { x: number; y: number };
}

interface CropOverlayProps {
  area: CropArea;
  /** Size of the picture in its own pixels */
  source: Size;
  /** Width divided by height that the corners keep */
  ratio?: number;
  /** Has to match the transform of the element around it */
  orientation?: Orientation;
  /** Gets the new selection once, at the end of a drag or at each key */
  onChange: (area: CropArea) => void;
}

/**
 * Selection on top of a picture. It fills its parent, which has to be exactly as large
 * as the picture and is turned and flipped together with it.
 */
export function CropOverlay({
  area: savedArea,
  source,
  ratio,
  orientation = UPRIGHT,
  onChange,
}: CropOverlayProps) {
  const { t } = useI18n();
  const overlayRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The selection while it is dragged */
  const [draft, setDraft] = useState<CropArea | null>(null);
  const area = draft ?? savedArea;

  const changeArea = (handle: Handle, dx: number, dy: number) =>
    handle === 'move'
      ? moveArea(savedArea, dx, dy, source)
      : resizeArea(savedArea, handle, dx, dy, source, ratio);

  const startDrag = (handle: Handle) => (event: PointerEvent<HTMLElement>) => {
    const box = overlayRef.current?.getBoundingClientRect();
    // Without a size there is nothing to measure the movement with
    if (event.button !== 0 || !box?.width || !box.height) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      handle,
      x: event.clientX,
      y: event.clientY,
      scale: getScale(box, source, orientation),
    });
  };
  /** The dragged selection; null without a drag or a movement */
  const readDrag = ({ clientX, clientY }: PointerEvent) => {
    if (!drag) return null;
    const { handle, x, y, scale } = drag;
    if (clientX === x && clientY === y) return null;
    const { dx, dy } = toPictureDelta(clientX - x, clientY - y, orientation);
    return changeArea(handle, dx * scale.x, dy * scale.y);
  };
  const cancelDrag = () => {
    setDrag(null);
    setDraft(null);
  };
  const endDrag = (event: PointerEvent) => {
    const next = readDrag(event);
    if (next) onChange(next);
    cancelDrag();
  };

  const handleKeyDown = (handle: Handle) => (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    if (!arrow || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    const pixels = event.shiftKey ? 10 : 1;
    const { dx, dy } = toPictureDelta(
      arrow[0] * pixels,
      arrow[1] * pixels,
      orientation
    );
    onChange(changeArea(handle, dx, dy));
  };

  const handleProps = (handle: Handle) => ({
    type: 'button' as const,
    onPointerDown: startDrag(handle),
    onPointerMove: (event: PointerEvent) => setDraft(readDrag(event)),
    onPointerUp: endDrag,
    onPointerCancel: cancelDrag,
    onKeyDown: handleKeyDown(handle),
  });

  const left = percent(area.x, source.width);
  const top = percent(area.y, source.height);
  const right = percent(area.x + area.width, source.width);
  const bottom = percent(area.y + area.height, source.height);

  return (
    <div ref={overlayRef} className="absolute inset-0">
      {/* All but the selection */}
      <div
        className="pointer-events-none absolute inset-0 bg-black/50"
        style={{
          clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${left} ${top}, ${left} ${bottom}, ${right} ${bottom}, ${right} ${top}, ${left} ${top})`,
        }}
      />
      <div
        className="absolute border-2 border-white"
        style={{
          left,
          top,
          width: percent(area.width, source.width),
          height: percent(area.height, source.height),
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/50" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/50" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/50" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/50" />
        </div>
        <button
          {...handleProps('move')}
          aria-label={t('common.studio.moveSelection')}
          className={cn('absolute inset-0 cursor-move touch-none', RING)}
        />
        {CORNERS.map((corner) => {
          const shownCorner = getShownCorner(corner, orientation);
          return (
            <button
              {...handleProps(corner)}
              key={corner}
              aria-label={t(`common.studio.corner.${shownCorner}`)}
              className={cn(
                // Larger than it looks, to be easy to hit
                'absolute flex size-6 -translate-1/2 touch-none items-center justify-center rounded-sm pointer-coarse:size-11',
                CORNER_POSITIONS[corner],
                CORNER_CURSORS[shownCorner],
                RING
              )}
            >
              <span className="size-3 border border-black bg-white" />
            </button>
          );
        })}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-2 left-1/2 rounded-sm bg-black/80 px-2 py-0.5 text-xs whitespace-nowrap text-white"
          // Undoes the transform of the picture, so that the text stays readable
          style={{
            transform: [
              'translateX(-50%)',
              orientation.flipHorizontal && 'scaleX(-1)',
              orientation.flipVertical && 'scaleY(-1)',
              orientation.rotation > 0 && `rotate(${-orientation.rotation}deg)`,
            ]
              .filter(Boolean)
              .join(' '),
          }}
        >
          {formatSize(area)}
        </div>
      </div>
      {/* Only finished changes: every step of a drag would be too much to hear */}
      <p role="status" className="sr-only">
        {`X ${Math.round(savedArea.x)}, Y ${Math.round(savedArea.y)}, ${formatSize(savedArea)}`}
      </p>
    </div>
  );
}
