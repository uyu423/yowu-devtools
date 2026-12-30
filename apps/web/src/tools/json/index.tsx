import type { ToolModule } from '@/tools/types';
import { JsonTool } from './JsonTool';
import { DEFAULT_STATE, type JsonToolState } from './state';

export const jsonTool: ToolModule<JsonToolState> = {
  defaultState: DEFAULT_STATE,
  Component: JsonTool,
};
