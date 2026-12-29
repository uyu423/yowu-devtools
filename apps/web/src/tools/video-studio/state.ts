import { pickSettings } from '@/components/studio/pipelinePreset';
import { toEven } from './constants';
import type { VideoPipelineConfig } from './processing/types';
import type { VideoInfo, VideoStudioState } from './types';

export const DEFAULT_STATE: VideoStudioState = {
  trimEnabled: false,
  cutEnabled: false,
  cropEnabled: false,
  resizeEnabled: false,

  thumbnailTime: 0,
  thumbnailFormat: 'jpeg',

  trimStart: 0,
  trimEnd: 0,

  cutSegments: [],

  cropArea: null,

  resizeWidth: 1920,
  resizeHeight: 1080,
  resizeLockAspect: true,
  resizeMode: 'contain',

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

/** The other settings start from their defaults for whoever opens the link. */
export const shareStateFilter = (
  state: VideoStudioState
): VideoStudioState => ({
  ...DEFAULT_STATE,
  ...pickSettings(state, [...PIPELINE_KEYS, 'trimStart', 'trimEnd']),
});

/** The settings that a new video or a reset replaces: all of the video */
export const getVideoSettings = ({ width, height, duration }: VideoInfo) => ({
  trimStart: 0,
  trimEnd: duration,
  // Segments of another video would remove arbitrary parts of this one
  cutSegments: [],
  cropArea: { x: 0, y: 0, width, height },
  resizeWidth: toEven(width),
  resizeHeight: toEven(height),
  thumbnailTime: 0,
});

/** What the export gets. The settings that depend on the video may be stored ones. */
export const getPipelineConfig = (
  state: VideoStudioState,
  { width, height, duration }: VideoInfo
): VideoPipelineConfig => ({
  source: { width, height },
  trim: {
    enabled: state.trimEnabled,
    start: state.trimStart,
    end: state.trimEnd || duration,
  },
  cut: { enabled: state.cutEnabled, segments: state.cutSegments },
  crop: { enabled: state.cropEnabled, area: state.cropArea },
  resize: {
    enabled: state.resizeEnabled,
    width: state.resizeWidth,
    height: state.resizeHeight,
    mode: state.resizeMode,
  },
  export: { format: state.exportFormat, qualityPreset: state.qualityPreset },
});
