import { getMimeType } from '../formats';
import type { ExportFormat } from '../types';
import { ImageError } from './ImageError';

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new ImageError(
      'canvasFailed',
      `No canvas of ${width} × ${height} pixels`
    );
  }
  return { canvas, context };
}

/** `quality` from 1 to 100. PNG has none. */
export const encodeCanvas = (
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number
) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else {
          reject(
            new ImageError(
              'encodeFailed',
              `No ${getMimeType(format)} of ${canvas.width} × ${canvas.height} pixels`
            )
          );
        }
      },
      getMimeType(format),
      format === 'png' ? undefined : quality / 100
    );
  });
