import type { ToolModule } from '@/tools/types';
import { RegexTool } from './RegexTool';
import { DEFAULT_STATE, type RegexToolState } from './state';

export const regexTool: ToolModule<RegexToolState> = {
  defaultState: DEFAULT_STATE,
  Component: RegexTool,
};
