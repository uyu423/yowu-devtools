export interface Base64State {
  input: string;
  mode: 'encode' | 'decode';
  urlSafe: boolean;
}

export const DEFAULT_STATE: Base64State = {
  input: '',
  mode: 'encode',
  urlSafe: false,
};
