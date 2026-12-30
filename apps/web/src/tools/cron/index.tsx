import type { ToolModule } from '@/tools/types';
import { CronTool } from './CronTool';
import { DEFAULT_STATE, type CronToolState } from './state';

export const cronTool: ToolModule<CronToolState> = {
  defaultState: DEFAULT_STATE,
  Component: CronTool,
};
