import type { ToolModule } from '@/tools/types';
import { DiffTool } from './DiffTool';
import { DEFAULT_STATE, type DiffToolState } from './state';

export const diffTool: ToolModule<DiffToolState> = {
  defaultState: DEFAULT_STATE,
  Component: DiffTool,
};
