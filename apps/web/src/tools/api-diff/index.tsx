import type { ToolModule } from '@/tools/types';
import { ApiDiffTool } from './ApiDiffTool';
import { DEFAULT_STATE } from './state';
import type { ApiDiffState } from './types';

export const apiDiffTool: ToolModule<ApiDiffState> = {
  defaultState: DEFAULT_STATE,
  Component: ApiDiffTool,
};
