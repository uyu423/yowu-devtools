import type { ToolModule } from '@/tools/types';
import { Base64Tool } from './Base64Tool';
import { DEFAULT_STATE, type Base64State } from './state';

export const base64Tool: ToolModule<Base64State> = {
  defaultState: DEFAULT_STATE,
  Component: Base64Tool,
};
