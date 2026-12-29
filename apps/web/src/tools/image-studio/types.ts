import type { CropArea, Orientation, Size } from '@/components/studio/cropArea';

export type { CropArea, Orientation };

export type AspectRatio =
  | 'free'
  | '1:1'
  | '4:3'
  | '3:2'
  | '16:9'
  | '2:3'
  | 'custom';
export type ResizeMode = 'contain' | 'cover' | 'stretch';
export type ResizeQuality = 'low' | 'medium' | 'high';
export type ExportFormat = 'png' | 'jpeg' | 'webp';

export interface ImageStudioState extends Orientation {
  cropEnabled: boolean;
  resizeEnabled: boolean;
  rotateEnabled: boolean;

  cropAspectRatio: AspectRatio;
  cropCustomRatio: Size;
  /** Null until an image is open */
  cropArea: CropArea | null;

  resizeWidth: number;
  resizeHeight: number;
  resizeLockAspect: boolean;
  resizeMode: ResizeMode;
  resizeQuality: ResizeQuality;

  exportFormat: ExportFormat;
  /** From 1 to 100, for JPEG and WebP */
  exportQuality: number;
  exportSuffix: string;
}
