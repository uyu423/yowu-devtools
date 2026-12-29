import type { CropArea } from '@/components/studio/cropArea';

export type { CropArea };

export type ResizeMode = 'contain' | 'cover' | 'stretch';
export type QualityPreset = 'fast' | 'balanced' | 'high';
export type ExportFormat = 'mp4' | 'webm';
export type ThumbnailFormat = 'png' | 'jpeg' | 'webp';

/** Part of the video to remove. Times in seconds. */
export interface CutSegment {
  id: string;
  start: number;
  end: number;
}

/** What the browser says about the open video */
export interface VideoInfo {
  width: number;
  height: number;
  /** In seconds */
  duration: number;
}

export interface VideoStudioState {
  trimEnabled: boolean;
  cutEnabled: boolean;
  cropEnabled: boolean;
  resizeEnabled: boolean;

  /** In seconds. The thumbnail is not a step: it has its own button. */
  thumbnailTime: number;
  thumbnailFormat: ThumbnailFormat;

  /** In seconds. An end of 0 stands for the end of the video. */
  trimStart: number;
  trimEnd: number;

  cutSegments: CutSegment[];

  /** Null until a video is open */
  cropArea: CropArea | null;

  resizeWidth: number;
  resizeHeight: number;
  resizeLockAspect: boolean;
  resizeMode: ResizeMode;

  exportFormat: ExportFormat;
  qualityPreset: QualityPreset;
  exportSuffix: string;
}
