export interface JwtDecoderState {
  token: string;
  /** HMAC secret or public key. Not stored by default, see `keyField` in useToolState. */
  verifyKey: string;
}

export const DEFAULT_STATE: JwtDecoderState = {
  token: '',
  verifyKey: '',
};
