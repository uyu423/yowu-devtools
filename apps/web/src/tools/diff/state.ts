export interface DiffToolState {
  left: string;
  right: string;
  view: 'split' | 'unified' | 'hunk';
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  contextLines: number;
}

export const DEFAULT_STATE: DiffToolState = {
  left: '',
  right: '',
  view: 'hunk',
  ignoreWhitespace: false,
  ignoreCase: false,
  contextLines: 3,
};
