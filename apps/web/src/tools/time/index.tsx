import type { ToolModule } from '@/tools/types';
import { TimeTool } from './TimeTool';
import { DEFAULT_STATE, type TimeToolState } from './state';

export const timeTool: ToolModule<TimeToolState> = {
  defaultState: DEFAULT_STATE,
  Component: TimeTool,
};
