import type { ToolModule } from '@/tools/types';
import { PasswordTool } from './PasswordTool';
import { DEFAULT_STATE, type PasswordToolState } from './state';

export const passwordTool: ToolModule<PasswordToolState> = {
  defaultState: DEFAULT_STATE,
  Component: PasswordTool,
};
