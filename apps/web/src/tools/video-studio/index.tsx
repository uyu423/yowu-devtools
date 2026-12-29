import type { ToolModule } from '@/tools/types';
import { DEFAULT_STATE } from './state';
import type { VideoStudioState } from './types';
import { VideoStudioTool } from './VideoStudioTool';

export const videoStudioTool: ToolModule<VideoStudioState> = {
  defaultState: DEFAULT_STATE,
  Component: VideoStudioTool,
};
