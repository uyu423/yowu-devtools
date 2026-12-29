import type { ToolModule } from '@/tools/types';
import { ImageStudioTool } from './ImageStudioTool';
import { DEFAULT_STATE } from './state';
import type { ImageStudioState } from './types';

export const imageStudioTool: ToolModule<ImageStudioState> = {
  defaultState: DEFAULT_STATE,
  Component: ImageStudioTool,
};
