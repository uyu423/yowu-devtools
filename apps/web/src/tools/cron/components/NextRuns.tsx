import { format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { Panel } from '@/components/common/Panel';
import { CopyButton } from '@/components/ui/CopyButton';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatDistance } from '@/lib/format';
import type { CronToolState } from '../state';

export function NextRuns({
  runs,
  timezone,
}: {
  runs: Date[];
  timezone: CronToolState['timezone'];
}) {
  const { t, locale } = useI18n();
  return (
    <Panel
      title={t('tool.cron.nextScheduledDates')}
      contentClassName=""
      summary={
        <span className="text-xs text-muted">
          {timezone === 'utc' ? t('tool.time.utcTimezone') : t('tool.time.localTimezone')}
        </span>
      }
      actions={
        <CopyButton
          size="sm"
          className="pointer-coarse:size-11"
          label={t('tool.cron.copyIso')}
          message={t('tool.cron.copiedNextRuns')}
          value={runs.map((date) => date.toISOString()).join('\n')}
        />
      }
    >
      <ul className="max-h-96 divide-y divide-line overflow-y-auto">
        {runs.map((date, idx) => (
          <li key={idx} className="flex flex-wrap justify-between gap-x-3 px-3 py-2">
            <span className="font-mono tabular-nums">
              {timezone === 'utc'
                ? formatInTimeZone(date, 'UTC', 'yyyy-MM-dd HH:mm:ss')
                : format(date, 'yyyy-MM-dd HH:mm:ss')}
            </span>
            <span className="text-muted tabular-nums">{formatDistance(date, locale)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
