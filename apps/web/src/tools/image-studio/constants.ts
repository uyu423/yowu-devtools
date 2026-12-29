import type {
  AspectRatio,
  ExportFormat,
  Orientation,
  ResizeMode,
  ResizeQuality,
} from './types';

/** 50 MB */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

export const INPUT_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/bmp',
];

export const ASPECT_RATIOS: AspectRatio[] = [
  'free',
  '1:1',
  '4:3',
  '3:2',
  '16:9',
  '2:3',
  'custom',
];
export const ROTATIONS: Orientation['rotation'][] = [0, 90, 180, 270];
export const RESIZE_MODES: ResizeMode[] = ['contain', 'cover', 'stretch'];
export const RESIZE_QUALITIES: ResizeQuality[] = ['low', 'medium', 'high'];
export const EXPORT_FORMATS: ExportFormat[] = ['png', 'jpeg', 'webp'];

/** Largest size that the fields accept. Browsers have limits for a canvas. */
export const MAX_SIZE = { width: 16384, height: 16384 };

export const RESIZE_PRESETS = [
  { label: 'HD (1280×720)', width: 1280, height: 720 },
  { label: 'Full HD (1920×1080)', width: 1920, height: 1080 },
  { label: '2K (2560×1440)', width: 2560, height: 1440 },
  { label: '4K (3840×2160)', width: 3840, height: 2160 },
  { label: 'Square (1024×1024)', width: 1024, height: 1024 },
  { label: 'Instagram (1080×1080)', width: 1080, height: 1080 },
  { label: 'Twitter Header (1500×500)', width: 1500, height: 500 },
];
