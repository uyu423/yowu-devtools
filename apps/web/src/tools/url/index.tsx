import type { ToolModule } from '@/tools/types';
import { UrlTool } from './UrlTool';
import { DEFAULT_STATE, type UrlToolState } from './state';

export const urlTool: ToolModule<UrlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: UrlTool,
};
