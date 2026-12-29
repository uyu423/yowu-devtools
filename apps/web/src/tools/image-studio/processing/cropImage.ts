import type { CropArea } from '../types';
import { createCanvas } from './canvas';

/** Whole pixels inside the image, at least one */
function clampArea(
  area: CropArea,
  maxWidth: number,
  maxHeight: number
): CropArea {
  const left = Math.round(area.x);
  const top = Math.round(area.y);
  const right = left + Math.round(area.width);
  const bottom = top + Math.round(area.height);

  const x = Math.min(Math.max(0, left), maxWidth - 1);
  const y = Math.min(Math.max(0, top), maxHeight - 1);
  return {
    x,
    y,
    width: Math.min(maxWidth, Math.max(x + 1, right)) - x,
    height: Math.min(maxHeight, Math.max(y + 1, bottom)) - y,
  };
}

export function cropImage(source: HTMLCanvasElement, area: CropArea) {
  const { x, y, width, height } = clampArea(area, source.width, source.height);
  // The area cannot start anywhere else if it is as large as the image
  if (width === source.width && height === source.height) return source;

  const { canvas, context } = createCanvas(width, height);
  context.drawImage(source, x, y, width, height, 0, 0, width, height);
  return canvas;
}
