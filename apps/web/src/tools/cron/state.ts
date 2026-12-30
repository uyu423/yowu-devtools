import type { CronSpec } from './types';

export interface CronToolState {
  /** Cron expression input */
  expression: string;
  /** Cron spec/dialect (default: 'auto') */
  spec: CronSpec;
  /** Include seconds field (6-field format) - synced with spec */
  hasSeconds: boolean;
  /** Timezone for calculations */
  timezone: 'local' | 'utc';
  /** Number of next runs to display */
  nextCount: 10 | 20 | 50;
  /** Base datetime for next runs calculation (ISO string, default: now) */
  fromDateTime?: string;
}

export const DEFAULT_STATE: CronToolState = {
  expression: '*/5 * * * *',
  spec: 'auto',
  hasSeconds: false,
  timezone: 'local',
  nextCount: 10,
  fromDateTime: undefined,
};

/** Choosing a spec also sets the seconds option that belongs to it */
export function changeSpec(spec: CronSpec): Partial<CronToolState> {
  if (spec === 'unix-seconds' || spec === 'quartz') {
    return { spec, hasSeconds: true };
  }
  if (spec === 'unix' || spec === 'k8s' || spec === 'jenkins') {
    return { spec, hasSeconds: false };
  }
  return { spec };
}
