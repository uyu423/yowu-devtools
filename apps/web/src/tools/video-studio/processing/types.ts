import type {
  CropArea,
  CutSegment,
  ExportFormat,
  QualityPreset,
  ResizeMode,
  ThumbnailFormat,
} from '../types';

export interface VideoPipelineConfig {
  /** Size of the input, when known */
  source?: { width: number; height: number };
  /** Times in seconds */
  trim: { enabled: boolean; start: number; end: number };
  cut: { enabled: boolean; segments: CutSegment[] };
  crop: { enabled: boolean; area: CropArea | null };
  resize: { enabled: boolean; width: number; height: number; mode: ResizeMode };
  export: { format: ExportFormat; qualityPreset: QualityPreset };
}

export interface ThumbnailConfig {
  /** In seconds */
  time: number;
  format: ThumbnailFormat;
}

export interface VideoProgress {
  stage:
    | 'loading-engine'
    | 'preparing'
    | 'processing'
    | 'finalizing'
    | 'complete';
  /** Percent of the stage */
  progress: number;
  /** Seconds of the output, as soon as FFmpeg reports them */
  time?: { done: number; total: number };
}

export type OnVideoProgress = (progress: VideoProgress) => void;

export type VideoErrorCode =
  | 'cancelled'
  | 'engineNotLoaded'
  | 'outOfMemory'
  | 'commandFailed'
  | 'noOutput';

/** Error with a code for the page. The message is a technical detail. */
export class VideoError extends Error {
  readonly code: VideoErrorCode;

  constructor(code: VideoErrorCode, message: string = code, cause?: unknown) {
    super(message, { cause });
    this.name = 'VideoError';
    this.code = code;
  }
}

export type VideoResult =
  | { success: true; blob: Blob }
  | { success: false; code: VideoErrorCode; detail: string };
