import type { ToolModule } from '@/tools/types';
import { YamlTool } from './YamlTool';
import { DEFAULT_STATE, type YamlToolState } from './state';

export const yamlTool: ToolModule<YamlToolState> = {
  defaultState: DEFAULT_STATE,
  Component: YamlTool,
};
