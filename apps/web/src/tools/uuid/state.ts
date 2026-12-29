export interface UuidToolState {
  type: 'uuid-v4' | 'uuid-v7' | 'ulid';
  count: number;
  format: 'lowercase' | 'uppercase';
}

export const DEFAULT_STATE: UuidToolState = {
  type: 'uuid-v4',
  count: 1,
  format: 'lowercase',
};

export const MAX_COUNT = 100;
