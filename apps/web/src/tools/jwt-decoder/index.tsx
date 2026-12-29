import type { ToolModule } from '@/tools/types';
import { JwtDecoderTool } from './JwtDecoderTool';
import { DEFAULT_STATE, type JwtDecoderState } from './state';

export const jwtDecoderTool: ToolModule<JwtDecoderState> = {
  defaultState: DEFAULT_STATE,
  Component: JwtDecoderTool,
};
