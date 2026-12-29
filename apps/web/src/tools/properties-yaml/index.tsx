import type { ToolModule } from '@/tools/types';
import type { Conversion } from './convert';
import { PropertiesYamlTool } from './PropertiesYamlTool';
import { DEFAULT_STATE } from './state';

export const propertiesYamlTool: ToolModule<Conversion> = {
  defaultState: DEFAULT_STATE,
  Component: PropertiesYamlTool,
};
