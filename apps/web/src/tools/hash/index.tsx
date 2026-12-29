import type { ToolModule } from '@/tools/types';
import { HashTool } from './HashTool';
import { DEFAULT_STATE, type HashToolState } from './state';

export const hashTool: ToolModule<HashToolState> = {
  defaultState: DEFAULT_STATE,
  Component: HashTool,
};
