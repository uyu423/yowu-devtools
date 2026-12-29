import type { ToolModule } from '@/tools/types';
import { CurlParserTool } from './CurlParserTool';
import { DEFAULT_STATE, type CurlParserState } from './state';

export const curlParserTool: ToolModule<CurlParserState> = {
  defaultState: DEFAULT_STATE,
  Component: CurlParserTool,
};
