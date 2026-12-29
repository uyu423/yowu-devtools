import type { ExportFormat, ThumbnailFormat } from './types';

interface Format {
  label: string;
  mimeType: string;
  extension: string;
}

export const FORMATS: Record<ExportFormat | ThumbnailFormat, Format> = {
  mp4: { label: 'MP4 (H.264)', mimeType: 'video/mp4', extension: '.mp4' },
  webm: { label: 'WebM (VP8)', mimeType: 'video/webm', extension: '.webm' },
  png: { label: 'PNG', mimeType: 'image/png', extension: '.png' },
  jpeg: { label: 'JPEG', mimeType: 'image/jpeg', extension: '.jpg' },
  webp: { label: 'WebP', mimeType: 'image/webp', extension: '.webp' },
};

const getBaseName = (fileName: string) =>
  fileName.replace(/\.[^/.]+$/, '') || 'video';

/** An empty suffix would suggest that the original was replaced */
export const buildOutputFileName = (
  originalFileName: string,
  suffix: string,
  format: ExportFormat
) =>
  `${getBaseName(originalFileName)}${suffix || '_edited'}${FORMATS[format].extension}`;

export const buildThumbnailFileName = (
  originalFileName: string,
  time: number,
  format: ThumbnailFormat
) =>
  `${getBaseName(originalFileName)}_thumbnail_${Math.floor(time)}s${FORMATS[format].extension}`;
