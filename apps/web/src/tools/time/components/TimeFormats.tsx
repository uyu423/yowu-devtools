import { format } from 'date-fns';
import { Panel } from '@/components/common/Panel';
import { useI18n } from '@/hooks/useI18nHooks';
import {
  formatKorean,
  formatLocal,
  formatSeconds,
  formatZoned,
  getTimezoneAbbr,
} from '../utils';
import { TimeFormatItem } from './TimeFormatItem';

/** Label, zone and the abbreviations shown while there is no date */
const ZONES = [
  ['usEastern', 'America/New_York', 'EST/EDT'],
  ['usPacific', 'America/Los_Angeles', 'PST/PDT'],
  ['uk', 'Europe/London', 'GMT/BST'],
  ['koreaJapan', 'Asia/Seoul', 'KST/JST'],
  ['china', 'Asia/Shanghai', 'CST'],
] as const;

const ROWS = 'divide-y divide-line px-3 py-1';

const show = (date: Date | null, toText: (date: Date) => string) =>
  date ? toText(date) : '-';

export function BasicFormats({ date }: { date: Date | null }) {
  const { t } = useI18n();
  return (
    <Panel
      title={t('tool.time.basicFormats')}
      contentClassName="grid gap-x-6 px-3 py-1 sm:grid-cols-2"
    >
      <TimeFormatItem label={t('tool.time.localTime')} value={show(date, formatLocal)} />
      <TimeFormatItem
        label={t('tool.time.utc')}
        value={show(date, (value) => value.toISOString())}
      />
      <TimeFormatItem
        label={t('tool.time.unixSeconds')}
        value={show(date, (value) => String(Math.floor(value.getTime() / 1000)))}
      />
      <TimeFormatItem
        label={t('tool.time.unixMilliseconds')}
        value={show(date, (value) => String(value.getTime()))}
      />
    </Panel>
  );
}

export function MoreFormats({ date }: { date: Date | null }) {
  const { t } = useI18n();
  // date-fns counts years before 1 upwards, so they need the era
  const era = date && date.getFullYear() < 1 ? ' G' : '';

  return (
    <div className="flex flex-col gap-4">
      <Panel title={t('tool.time.standardFormats')} contentClassName={ROWS}>
        <TimeFormatItem label="RFC 2822" value={show(date, (value) => value.toUTCString())} />
        <TimeFormatItem label="RFC 3339" value={show(date, formatSeconds)} />
        <TimeFormatItem label="ISO 8601" value={show(date, formatSeconds)} />
      </Panel>

      <Panel title={t('tool.time.humanReadable')} contentClassName={ROWS}>
        <TimeFormatItem
          label={t('tool.time.humanReadableGlobal')}
          value={show(date, (value) => format(value, `MMMM dd, yyyy${era}, hh:mm:ss a`))}
        />
        <TimeFormatItem
          label={t('tool.time.humanReadableKorea')}
          value={show(date, formatKorean)}
        />
        <TimeFormatItem
          label={t('tool.time.dayOfWeek')}
          value={show(date, (value) => format(value, `EEEE, MMMM dd, yyyy${era}`))}
        />
      </Panel>

      <Panel title={t('tool.time.timezoneFormats')} contentClassName={ROWS}>
        {ZONES.map(([key, zone, names]) => (
          <TimeFormatItem
            key={key}
            label={`${t(`tool.time.${key}`)} (${date ? getTimezoneAbbr(date, zone) : names})`}
            value={show(date, (value) => formatZoned(value, zone))}
          />
        ))}
      </Panel>
    </div>
  );
}
