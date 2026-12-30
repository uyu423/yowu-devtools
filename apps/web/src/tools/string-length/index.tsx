import type { ToolModule } from '@/tools/types';
import { StringLengthTool } from './StringLengthTool';
import { DEFAULT_STATE, type StringLengthToolState } from './state';

export const stringLengthTool: ToolModule<StringLengthToolState> = {
  defaultState: DEFAULT_STATE,
  Component: StringLengthTool,
};
