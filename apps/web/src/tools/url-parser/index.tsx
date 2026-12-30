import type { ToolModule } from '@/tools/types';
import { UrlParserTool } from './UrlParserTool';
import { DEFAULT_STATE, type QueryStringToolState } from './state';

export const urlParserTool: ToolModule<QueryStringToolState> = {
  defaultState: DEFAULT_STATE,
  Component: UrlParserTool,
};
