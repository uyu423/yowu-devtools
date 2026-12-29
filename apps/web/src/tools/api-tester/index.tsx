import type { ToolModule } from '@/tools/types';
import { ApiTesterTool } from './ApiTesterTool';
import { DEFAULT_STATE } from './state';
import type { ApiTesterState } from './types';

export const apiTesterTool: ToolModule<ApiTesterState> = {
  defaultState: DEFAULT_STATE,
  Component: ApiTesterTool,
};
