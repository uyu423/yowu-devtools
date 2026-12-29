import type { VideoStudioState, ExportFormat, QualityPreset, PipelineStep } from './types';
import { Scissors, ScissorsLineDashed, Crop, Maximize2, Download } from 'lucide-react';

export const DEFAULT_STATE: VideoStudioState = {
  // Pipeline steps - all disabled by default (thumbnail is separate)
  trimEnabled: false,
  cutEnabled: false,
  cropEnabled: false,
  resizeEnabled: false,

  // Thumbnail settings (separate from pipeline - outputs image, not video)
  thumbnailTime: 0,
  thumbnailFormat: 'jpeg',

  // Trim settings
  trimStart: 0,
  trimEnd: 0,

  // Cut settings
  cutSegments: [],

  // Crop settings
  cropArea: null,

  // Resize settings
  resizeWidth: 1920,
  resizeHeight: 1080,
  resizeLockAspect: true,
  resizeMode: 'contain',

  // Export settings
  exportFormat: 'mp4',
  qualityPreset: 'balanced',
  exportSuffix: '',
};

/** The settings that a preset contains. The others depend on the video. */
export const PIPELINE_KEYS = [
  'trimEnabled',
  'cutEnabled',
  'cropEnabled',
  'resizeEnabled',
  'resizeWidth',
  'resizeHeight',
  'resizeLockAspect',
  'resizeMode',
  'exportFormat',
  'qualityPreset',
  'exportSuffix',
] as const satisfies (keyof VideoStudioState)[];

export type PipelineSettings = Pick<
  VideoStudioState,
  (typeof PIPELINE_KEYS)[number]
>;

export const QUALITY_PRESET_OPTIONS: { value: QualityPreset; label: string; description: string }[] = [
  { value: 'fast', label: 'Fast', description: 'Faster encoding, larger file size' },
  { value: 'balanced', label: 'Balanced', description: 'Good balance of speed and quality' },
  { value: 'high', label: 'High Quality', description: 'Best quality, slower encoding' },
];

export const RESIZE_MODE_OPTIONS: { value: string; label: string; description: string }[] = [
  { value: 'contain', label: 'Contain', description: 'Fit within bounds, may have letterbox' },
  { value: 'cover', label: 'Cover', description: 'Fill bounds, may crop edges' },
  { value: 'stretch', label: 'Stretch', description: 'Ignore aspect ratio' },
];

export const EXPORT_FORMAT_OPTIONS: { value: string; label: string; mimeType: string; extension: string }[] = [
  { value: 'mp4', label: 'MP4 (H.264)', mimeType: 'video/mp4', extension: '.mp4' },
  { value: 'webm', label: 'WebM (VP8)', mimeType: 'video/webm', extension: '.webm' },
];

// Pipeline steps for video processing (thumbnail is separate - it outputs image, not video)
export const PIPELINE_STEPS: Omit<PipelineStep, 'enabled'>[] = [
  { id: 'trim', name: 'Trim', icon: Scissors },
  { id: 'cut', name: 'Remove Segments', icon: ScissorsLineDashed },
  { id: 'crop', name: 'Crop', icon: Crop },
  { id: 'resize', name: 'Resize', icon: Maximize2 },
  { id: 'export', name: 'Export', icon: Download },
];

// Thumbnail formats (separate from video pipeline)
export const THUMBNAIL_FORMAT_OPTIONS = [
  { value: 'png', label: 'PNG', mimeType: 'image/png', extension: '.png' },
  { value: 'jpeg', label: 'JPEG', mimeType: 'image/jpeg', extension: '.jpg' },
  { value: 'webp', label: 'WebP', mimeType: 'image/webp', extension: '.webp' },
];

// Maximum file size in bytes (500MB for video)
export const MAX_FILE_SIZE = 500 * 1024 * 1024;

// Warning threshold for mobile (300MB)
export const MOBILE_WARNING_THRESHOLD = 300 * 1024 * 1024;

// Supported input formats
export const SUPPORTED_INPUT_FORMATS = [
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'video/x-msvideo',
  'video/x-matroska',
];

// Common resize presets for video
export const RESIZE_PRESETS = [
  { label: '480p', width: 854, height: 480 },
  { label: '720p (HD)', width: 1280, height: 720 },
  { label: '1080p (Full HD)', width: 1920, height: 1080 },
  { label: '1440p (2K)', width: 2560, height: 1440 },
  { label: '2160p (4K)', width: 3840, height: 2160 },
];

// Video encoders work on 2x2 blocks: H.264 rejects odd sizes
export const toEven = (size: number): number => Math.max(2, Math.round(size / 2) * 2);

// Name of the exported file; an empty suffix would suggest the original was replaced
export const buildOutputFileName = (
  originalFileName: string,
  suffix: string,
  format: ExportFormat
): string => {
  const baseName = originalFileName.replace(/\.[^/.]+$/, '') || 'video';
  const extension = EXPORT_FORMAT_OPTIONS.find((f) => f.value === format)?.extension || '.mp4';
  return `${baseName}${suffix || '_edited'}${extension}`;
};

// Time format helpers
export const formatTime = (seconds: number): string => {
  // Rounded down, so that the printed duration never exceeds the real one.
  // The tiny addend absorbs floating point error (2.3 * 100 = 229.99999999999997).
  const hundredths = Math.floor(seconds * 100 + 1e-6);
  const h = Math.floor(hundredths / 360000);
  const m = Math.floor((hundredths % 360000) / 6000);
  const s = Math.floor((hundredths % 6000) / 100);
  const pad = (value: number) => value.toString().padStart(2, '0');

  const rest = `${pad(s)}.${pad(hundredths % 100)}`;
  return h > 0 ? `${h}:${pad(m)}:${rest}` : `${m}:${rest}`;
};

/** Reads "h:mm:ss.xx", "m:ss" or "ss"; NaN when the text is not a time. */
export const parseTime = (timeStr: string): number => {
  const match = /^(?:(?:(\d*):)?(\d*):)?(\d*(?:\.\d*)?)$/.exec(timeStr.trim());
  if (!match) return NaN;
  const [h, m, s] = match.slice(1).map((part) => Number(part || 0));
  return h * 3600 + m * 60 + s;
};

