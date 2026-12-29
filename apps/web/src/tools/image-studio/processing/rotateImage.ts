import { isSideways } from '@/components/studio/cropArea';
import type { Orientation } from '../types';
import { createCanvas } from './canvas';

/** Flips the image first and turns it second, like the preview */
export function rotateImage(
  source: HTMLCanvasElement,
  orientation: Orientation
) {
  const { rotation, flipHorizontal, flipVertical } = orientation;
  if (rotation === 0 && !flipHorizontal && !flipVertical) return source;

  const [width, height] = isSideways(orientation)
    ? [source.height, source.width]
    : [source.width, source.height];
  const { canvas, context } = createCanvas(width, height);
  context.translate(width / 2, height / 2);
  if (rotation !== 0) context.rotate((rotation * Math.PI) / 180);
  // The canvas applies the last transform first
  context.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1);
  context.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}
