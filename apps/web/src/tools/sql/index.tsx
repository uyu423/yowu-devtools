import type { ToolModule } from '@/tools/types';
import { SqlTool } from './SqlTool';
import { DEFAULT_STATE, type SqlToolState } from './state';

export const sqlTool: ToolModule<SqlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: SqlTool,
};
