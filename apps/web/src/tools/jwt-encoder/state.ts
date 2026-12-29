export interface JwtEncoderState {
  headerJson: string;
  payloadJson: string;
  /** Applies only if the header has no "alg" */
  algorithm: 'none' | 'HS256' | 'HS384' | 'HS512';
  /** Not stored by default, see `keyField` in useToolState */
  secretKey: string;
}

export const DEFAULT_STATE: JwtEncoderState = {
  headerJson: JSON.stringify({ alg: 'none', typ: 'JWT' }, null, 2),
  payloadJson: JSON.stringify({ sub: '1234567890', name: 'John Doe' }, null, 2),
  algorithm: 'none',
  secretKey: '',
};
