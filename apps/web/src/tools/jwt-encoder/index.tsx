import type { ToolModule } from '@/tools/types';
import { JwtEncoderTool } from './JwtEncoderTool';
import { DEFAULT_STATE, type JwtEncoderState } from './state';

export const jwtEncoderTool: ToolModule<JwtEncoderState> = {
  defaultState: DEFAULT_STATE,
  Component: JwtEncoderTool,
};
