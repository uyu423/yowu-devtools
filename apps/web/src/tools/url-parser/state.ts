export interface QueryStringToolState {
  input: string;
  showDecoded: boolean;
  showRaw: boolean;
}

export const DEFAULT_STATE: QueryStringToolState = {
  input: '',
  showDecoded: true,
  showRaw: false,
};
