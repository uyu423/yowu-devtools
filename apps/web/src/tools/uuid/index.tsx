import type { ToolModule } from '@/tools/types';
import { DEFAULT_STATE, type UuidToolState } from './state';
import { UuidTool } from './UuidTool';

export const uuidTool: ToolModule<UuidToolState> = {
  defaultState: DEFAULT_STATE,
  Component: UuidTool,
};
