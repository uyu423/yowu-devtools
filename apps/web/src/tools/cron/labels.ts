import type { CronFieldType, CronSpec } from './types';

/** Keys below `tool.cron.` */
export const SPEC_OPTIONS: { value: CronSpec; labelKey: string; descKey: string }[] = [
  { value: 'auto', labelKey: 'specAuto', descKey: 'specAutoDesc' },
  { value: 'unix', labelKey: 'specUnix', descKey: 'specUnixDesc' },
  { value: 'unix-seconds', labelKey: 'specUnixSeconds', descKey: 'specUnixSecondsDesc' },
  { value: 'quartz', labelKey: 'specQuartz', descKey: 'specQuartzDesc' },
  { value: 'aws', labelKey: 'specAws', descKey: 'specAwsDesc' },
  { value: 'k8s', labelKey: 'specK8s', descKey: 'specK8sDesc' },
  { value: 'jenkins', labelKey: 'specJenkins', descKey: 'specJenkinsDesc' },
];

/** Keys below `tool.cron.` */
export const FIELD_LABEL_KEYS: Record<CronFieldType, string> = {
  seconds: 'fieldSeconds',
  minutes: 'fieldMinutes',
  hours: 'fieldHours',
  dayOfMonth: 'fieldDom',
  month: 'fieldMonth',
  dayOfWeek: 'fieldDow',
  year: 'fieldYear',
};
