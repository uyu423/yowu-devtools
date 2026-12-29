import type { ToolModule } from '@/tools/types';
import { ApiBurstTestTool } from './ApiBurstTestTool';
import { DEFAULT_STATE } from './state';
import type { ApiBurstTestState } from './types';

export const apiBurstTestTool: ToolModule<ApiBurstTestState> = {
  defaultState: DEFAULT_STATE,
  Component: ApiBurstTestTool,
};
