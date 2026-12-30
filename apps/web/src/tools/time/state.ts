export interface TimeToolState {
  epochInput: string;
  epochUnit: 'ms' | 's';
  isoInput: string;
  timezone: 'local' | 'utc';
}

export const DEFAULT_STATE: TimeToolState = {
  epochInput: '',
  epochUnit: 'ms',
  isoInput: '',
  timezone: 'local',
};
