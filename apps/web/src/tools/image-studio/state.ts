import { getFullArea, type Size } from '@/components/studio/cropArea';
import { pickSettings } from '@/components/studio/pipelinePreset';
import type { ImagePipelineConfig } from './processing/processImage';
import type { ImageStudioState } from './types';

export const DEFAULT_STATE: ImageStudioState = {
  cropEnabled: false,
  resizeEnabled: false,
  rotateEnabled: false,

  cropAspectRatio: 'free',
  cropCustomRatio: { width: 16, height: 9 },
  cropArea: null,

  resizeWidth: 1920,
  resizeHeight: 1080,
  resizeLockAspect: true,
  resizeMode: 'contain',
  resizeQuality: 'high',

  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,

  exportFormat: 'png',
  exportQuality: 85,
  exportSuffix: '',
};

/** The settings that a preset and a share link contain: all but the crop area */
export const PIPELINE_KEYS = [
  'cropEnabled',
  'cropAspectRatio',
  'cropCustomRatio',
  'resizeEnabled',
  'resizeWidth',
  'resizeHeight',
  'resizeLockAspect',
  'resizeMode',
  'resizeQuality',
  'rotateEnabled',
  'rotation',
  'flipHorizontal',
  'flipVertical',
  'exportFormat',
  'exportQuality',
  'exportSuffix',
] as const satisfies (keyof ImageStudioState)[];

export type PipelineSettings = Pick<
  ImageStudioState,
  (typeof PIPELINE_KEYS)[number]
>;

/** The crop area belongs to an image, which is not shared */
export const shareStateFilter = (state: ImageStudioState): ImageStudioState => ({
  ...pickSettings(state, PIPELINE_KEYS),
  cropArea: null,
});

/** The settings that a new image or a reset replaces: all of the image */
export const getImageSettings = (size: Size) => ({
  cropArea: getFullArea(size),
  resizeWidth: size.width,
  resizeHeight: size.height,
});

/** Null for a step that is off */
export const getSteps = (
  state: ImageStudioState
): Omit<ImagePipelineConfig, 'export'> => ({
  crop: state.cropEnabled ? state.cropArea : null,
  rotate: state.rotateEnabled ? state : null,
  resize: state.resizeEnabled
    ? {
        width: state.resizeWidth,
        height: state.resizeHeight,
        mode: state.resizeMode,
        quality: state.resizeQuality,
      }
    : null,
});
