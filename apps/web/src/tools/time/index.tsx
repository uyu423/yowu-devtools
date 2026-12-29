 
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Panel } from '@/components/common/Panel';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { RadioGroup } from '@/components/ui/RadioGroup';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useI18n } from '@/hooks/useI18nHooks';
import { useToolSetup } from '@/hooks/useToolSetup';
import { format } from 'date-fns';
import {
  formatKorean,
  formatLocal,
  formatLocalIso,
  formatZoned,
  getTimezoneAbbr,
  parseIso,
} from './utils';
import { ShareModal } from '@/components/common/ShareModal';

interface TimeToolState {
  epochInput: string;
  epochUnit: 'ms' | 's';
  isoInput: string;
  timezone: 'local' | 'utc';
}

const DEFAULT_STATE: TimeToolState = {
  epochInput: '',
  epochUnit: 'ms',
  isoInput: '',
  timezone: 'local',
};

/** Label, zone and the abbreviations shown while there is no date */
const ZONES = [
  ['usEastern', 'America/New_York', 'EST/EDT'],
  ['usPacific', 'America/Los_Angeles', 'PST/PDT'],
  ['uk', 'Europe/London', 'GMT/BST'],
  ['koreaJapan', 'Asia/Seoul', 'KST/JST'],
  ['china', 'Asia/Shanghai', 'CST'],
] as const;

const ROWS = 'divide-y divide-line px-3 py-1';

// Time format item component
const TimeFormatItem: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => {
  const { t } = useI18n();
  return (
    <div className="flex min-h-12 items-center justify-between gap-2 py-1">
      <div className="min-w-0 flex-1">
        <span className="font-medium">{label}</span>
        <div translate="no" className="font-mono text-xs break-all text-muted">
          {value}
        </div>
      </div>
      {value !== '-' && (
        <CopyButton
          size="sm"
          value={value}
          label={t('common.copyItem').replace('{name}', () => label)}
        />
      )}
    </div>
  );
};

const TimeTool: React.FC = () => {
  const {
    state,
    setState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<TimeToolState>('time', 'time', DEFAULT_STATE);

  const epoch = useMemo(
    () => readEpoch(state.epochInput, state.epochUnit),
    [state.epochInput, state.epochUnit]
  );
  const iso = useMemo(() => readIso(state.isoInput), [state.isoInput]);
  const epochError = epoch.error && t(epoch.error);
  const isoError = iso.error && t(iso.error);
  // The ISO field comes first because it keeps milliseconds in seconds mode
  const derivedDate = epoch.error || iso.error ? null : (iso.date ?? epoch.date);

  const handleEpochChange = (value: string) => {
    const { date } = readEpoch(value, state.epochUnit);
    setState((prev) => ({
      ...prev,
      epochInput: value,
      isoInput: formatIsoInput(date, prev.timezone),
    }));
  };

  const handleIsoChange = (value: string) => {
    const { date } = readIso(value);
    setState((prev) => ({
      ...prev,
      isoInput: value,
      epochInput: formatEpochInput(date, prev.epochUnit),
    }));
  };

  const handleUnitChange = (unit: 'ms' | 's') => {
    setState((prev) => ({
      ...prev,
      epochUnit: unit,
      // An empty epoch has nothing to reinterpret, so the ISO text stays
      isoInput: prev.epochInput.trim()
        ? formatIsoInput(readEpoch(prev.epochInput, unit).date, prev.timezone)
        : prev.isoInput,
    }));
  };

  const handleTimezoneChange = (timezone: 'local' | 'utc') => {
    setState((prev) => ({
      ...prev,
      timezone,
      isoInput: derivedDate ? formatIsoInput(derivedDate, timezone) : prev.isoInput,
    }));
  };

  const handleSetNow = () => {
    const now = new Date(Date.now());
    setState((prev) => ({
      ...prev,
      epochInput: formatEpochInput(now, prev.epochUnit),
      isoInput: formatIsoInput(now, prev.timezone),
    }));
  };

  // date-fns counts years before 1 upwards, so they need the era
  const era = derivedDate && derivedDate.getFullYear() < 1 ? ' G' : '';
  const show = (toText: (date: Date) => string) =>
    derivedDate ? toText(derivedDate) : '-';

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-3xl mx-auto">
      <ToolHeader
        title={t('tool.time.title')}
        description={t('tool.time.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />
      <div className="flex flex-col gap-4">
        <Panel contentClassName="flex flex-col gap-3 p-3">
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Field
              label={t('tool.time.epochTimestamp')}
              help={t('tool.time.epochTooltip')}
              className="min-w-60 flex-1"
            >
              <Input
                value={state.epochInput}
                onChange={(e) => handleEpochChange(e.target.value)}
                aria-invalid={epochError ? true : undefined}
                isCode
                trimsPaste
                inputMode="numeric"
                className="font-mono"
                placeholder={t('tool.time.epochPlaceholder')}
              />
            </Field>
            <RadioGroup
              label={t('tool.time.epochUnit')}
              value={state.epochUnit}
              onChange={handleUnitChange}
              options={[
                {
                  value: 'ms',
                  label: t('tool.time.milliseconds'),
                  help: t('tool.time.msTooltip'),
                },
                {
                  value: 's',
                  label: t('tool.time.seconds'),
                  help: t('tool.time.secTooltip'),
                },
              ]}
            />
          </div>
          {epochError && (
            <ErrorBanner message={t('tool.time.epochInputError')} details={epochError} />
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Field
              label={t('tool.time.isoDate')}
              help={t('tool.time.isoTooltip')}
              className="min-w-60 flex-1"
            >
              <Input
                value={state.isoInput}
                onChange={(e) => handleIsoChange(e.target.value)}
                aria-invalid={isoError ? true : undefined}
                isCode
                trimsPaste
                className="font-mono"
                placeholder={t('tool.time.isoPlaceholder')}
              />
            </Field>
            <div className="flex flex-col gap-1">
              <OptionLabel
                tooltip={`${t('tool.time.localTooltip')} ${t('tool.time.utcTooltip')}`}
                className="font-medium"
              >
                {t('tool.cron.timezone')}
              </OptionLabel>
              <SegmentedControl
                label={t('tool.cron.timezone')}
                value={state.timezone}
                onChange={handleTimezoneChange}
                options={[
                  { value: 'local', label: t('tool.time.local') },
                  { value: 'utc', label: t('tool.time.utc') },
                ]}
              />
            </div>
          </div>
          {isoError && (
            <ErrorBanner message={t('tool.time.isoInputError')} details={isoError} />
          )}

          <div>
            <Button onClick={handleSetNow}>{t('tool.time.setToNow')}</Button>
          </div>
        </Panel>

        <Panel
          title={t('tool.time.basicFormats')}
          contentClassName="grid gap-x-6 px-3 py-1 sm:grid-cols-2"
        >
          <TimeFormatItem label={t('tool.time.localTime')} value={show(formatLocal)} />
          <TimeFormatItem
            label={t('tool.time.utc')}
            value={show((date) => date.toISOString())}
          />
          <TimeFormatItem
            label={t('tool.time.unixSeconds')}
            value={show((date) => String(Math.floor(date.getTime() / 1000)))}
          />
          <TimeFormatItem
            label={t('tool.time.unixMilliseconds')}
            value={show((date) => String(date.getTime()))}
          />
        </Panel>
      </div>

      <GoogleAdsenseBlock />

      <div className="flex flex-col gap-4">
        <Panel title={t('tool.time.standardFormats')} contentClassName={ROWS}>
          <TimeFormatItem
            label="RFC 2822"
            value={show((date) => date.toUTCString())}
          />
          <TimeFormatItem label="RFC 3339" value={show(formatSeconds)} />
          <TimeFormatItem label="ISO 8601" value={show(formatSeconds)} />
        </Panel>

        <Panel title={t('tool.time.humanReadable')} contentClassName={ROWS}>
          <TimeFormatItem
            label={t('tool.time.humanReadableGlobal')}
            value={show((date) => format(date, `MMMM dd, yyyy${era}, hh:mm:ss a`))}
          />
          <TimeFormatItem
            label={t('tool.time.humanReadableKorea')}
            value={show(formatKorean)}
          />
          <TimeFormatItem
            label={t('tool.time.dayOfWeek')}
            value={show((date) => format(date, `EEEE, MMMM dd, yyyy${era}`))}
          />
        </Panel>

        <Panel title={t('tool.time.timezoneFormats')} contentClassName={ROWS}>
          {ZONES.map(([key, zone, names]) => (
            <TimeFormatItem
              key={key}
              label={`${t(`tool.time.${key}`)} (${
                derivedDate ? getTimezoneAbbr(derivedDate, zone) : names
              })`}
              value={show((date) => formatZoned(date, zone))}
            />
          ))}
        </Panel>
      </div>
    </div>
  );
};

type Reading = { date: Date | null; error: string | null };

/** Reads the epoch field; `error` is a translation key. */
function readEpoch(value: string, unit: 'ms' | 's'): Reading {
  const trimmed = value.trim();
  if (!trimmed) return { date: null, error: null };
  if (!/^[-]?\d+(\.\d+)?$/.test(trimmed)) {
    return { date: null, error: 'tool.time.pleaseEnterNumeric' };
  }
  // Moving the decimal point in the text is exact; 1.001 * 1000 is 1000.9999999999999
  const ms = Number(unit === 's' ? `${trimmed}e3` : trimmed);
  if (!Number.isFinite(ms)) {
    return { date: null, error: 'tool.time.numberOutOfRange' };
  }
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    return { date: null, error: 'tool.time.epochValueInvalid' };
  }
  return { date, error: null };
}

/** Reads the ISO field; `error` is a translation key. */
function readIso(value: string): Reading {
  if (!value.trim()) return { date: null, error: null };
  const date = parseIso(value);
  return { date, error: date ? null : 'tool.time.isoFormatInvalid' };
}

function formatEpochInput(date: Date | null, unit: 'ms' | 's'): string {
  if (!date) return '';
  const ms = date.getTime();
  return String(unit === 's' ? Math.floor(ms / 1000) : ms);
}

function formatIsoInput(date: Date | null, timezone: 'local' | 'utc'): string {
  if (!date) return '';
  return timezone === 'utc' ? date.toISOString() : formatLocalIso(date);
}

/** Local ISO 8601 in whole seconds, which is also valid RFC 3339 */
function formatSeconds(date: Date): string {
  return formatLocalIso(date).replace(/\.\d{3}/, '');
}

export const timeTool: ToolModule<TimeToolState> = {
  defaultState: DEFAULT_STATE,
  Component: TimeTool,
};
