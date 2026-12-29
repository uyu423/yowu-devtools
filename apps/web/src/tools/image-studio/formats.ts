import { EXPORT_FORMATS } from './constants';
import type { ExportFormat } from './types';

const EXTENSIONS: Record<ExportFormat, string> = {
  png: '.png',
  jpeg: '.jpg',
  webp: '.webp',
};

export const getMimeType = (format: ExportFormat) => `image/${format}`;

/** An empty suffix would suggest that the original was replaced */
export function buildOutputFileName(
  originalFileName: string,
  suffix: string,
  format: ExportFormat
) {
  const baseName = originalFileName.replace(/\.[^/.]+$/, '') || 'image';
  return `${baseName}${suffix || '_edited'}${EXTENSIONS[format]}`;
}

/** Not every browser can write WebP: it answers with a PNG then */
export function detectExportFormats(): ExportFormat[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const canWriteWebp = canvas
    .toDataURL('image/webp')
    .startsWith('data:image/webp');
  return EXPORT_FORMATS.filter((format) => format !== 'webp' || canWriteWebp);
}
