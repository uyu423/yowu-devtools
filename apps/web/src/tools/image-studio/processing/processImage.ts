import type { CropArea, ExportFormat, Orientation } from '../types';
import { createCanvas, encodeCanvas } from './canvas';
import { cropImage } from './cropImage';
import { ImageError, type ImageErrorCode } from './ImageError';
import { loadImage } from './loadImage';
import { resizeImage, type ResizeConfig } from './resizeImage';
import { rotateImage } from './rotateImage';

/** Null for a step that is off */
export interface ImagePipelineConfig {
  crop: CropArea | null;
  rotate: Orientation | null;
  resize: ResizeConfig | null;
  /** Quality from 1 to 100 */
  export: { format: ExportFormat; quality: number };
}

export type ImageResult =
  | { success: true; blob: Blob }
  | { success: false; code: ImageErrorCode; detail: string };

/**
 * Crops, then rotates, then resizes: so the size is that of the result, whatever the
 * other steps do. The image is encoded only once, at the end.
 */
export async function processImage(
  url: string,
  config: ImagePipelineConfig
): Promise<ImageResult> {
  try {
    const image = await loadImage(url);
    const start = createCanvas(image.width, image.height);
    start.context.drawImage(image, 0, 0);

    let { canvas } = start;
    if (config.crop) canvas = cropImage(canvas, config.crop);
    if (config.rotate) canvas = rotateImage(canvas, config.rotate);
    if (config.resize) canvas = resizeImage(canvas, config.resize);

    const { format, quality } = config.export;
    return { success: true, blob: await encodeCanvas(canvas, format, quality) };
  } catch (error) {
    return {
      success: false,
      code: error instanceof ImageError ? error.code : 'canvasFailed',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}
