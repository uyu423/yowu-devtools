import type { ExportFormat, QualityPreset, ResizeMode } from './types';

/** 500 MB */
export const MAX_FILE_SIZE = 500 * 1024 * 1024;

/** Above 300 MB a phone may be too slow */
export const MOBILE_WARNING_THRESHOLD = 300 * 1024 * 1024;

export const QUALITY_PRESETS: QualityPreset[] = ['fast', 'balanced', 'high'];
export const RESIZE_MODES: ResizeMode[] = ['contain', 'cover', 'stretch'];
export const EXPORT_FORMATS: ExportFormat[] = ['mp4', 'webm'];
export const CROP_RATIOS = ['free', '1:1', '4:3', '16:9', '9:16'] as const;

/** Largest side that the fields accept: 8K */
export const MAX_SIZE = { width: 7680, height: 4320 };

export const RESIZE_PRESETS = [
  { label: '480p', width: 854, height: 480 },
  { label: '720p (HD)', width: 1280, height: 720 },
  { label: '1080p (Full HD)', width: 1920, height: 1080 },
  { label: '1440p (2K)', width: 2560, height: 1440 },
  { label: '2160p (4K)', width: 3840, height: 2160 },
];

/** Video encoders work on blocks of 2 × 2 pixels: H.264 rejects odd sizes. */
export const toEven = (size: number) => Math.max(2, Math.round(size / 2) * 2);
