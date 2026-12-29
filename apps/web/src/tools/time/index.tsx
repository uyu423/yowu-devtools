/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { RadioGroup } from '@/components/ui/RadioGroup';
import { Tooltip } from '@/components/ui/Tooltip';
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

// Time format item component
const TimeFormatItem: React.FC<{
  label: string;
  value: string;
  tooltip?: string;
}> = ({ label, value, tooltip }) => {
  return (
    <div className="flex items-center justify-between gap-3 py-2 px-3 rounded-md hover:bg-blue-100/50 dark:hover:bg-blue-800/20 transition-colors">
      <div className="flex-1 min-w-0">
        {tooltip ? (
          <Tooltip content={tooltip}>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-help">
              {label}
            </span>
          </Tooltip>
        ) : (
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {label}
          </span>
        )}
        <div className="mt-1 font-mono text-xs text-gray-600 dark:text-gray-400 break-all">
          {value}
        </div>
      </div>
      {value !== '-' && (
        <CopyButton value={value} size="sm" />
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

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-3xl mx-auto">
      <ToolHeader
        title={t('tool.time.title')}
        description={t('tool.time.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-xs space-y-4">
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
        </div>

        <div className="flex justify-center">
          <Button onClick={handleSetNow}>{t('tool.time.setToNow')}</Button>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-xs space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field
              label={t('tool.time.isoDate')}
              help={t('tool.time.isoTooltip')}
              className="min-w-60 flex-1"
            >
              <Input
                value={state.isoInput}
                onChange={(e) => handleIsoChange(e.target.value)}
                aria-invalid={isoError ? true : undefined}
                className="font-mono"
                placeholder={t('tool.time.isoPlaceholder')}
              />
            </Field>
            <div className="flex items-center gap-2 text-sm">
              {(['local', 'utc'] as const).map((tz) => (
                <Tooltip
                  key={tz}
                  content={
                    tz === 'local'
                      ? t('tool.time.localTooltip')
                      : t('tool.time.utcTooltip')
                  }
                >
                  <button
                    type="button"
                    aria-pressed={state.timezone === tz}
                    onClick={() => handleTimezoneChange(tz)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors ${
                      state.timezone === tz
                        ? 'border-blue-600 dark:border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30'
                        : 'border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {tz === 'local' ? t('tool.time.local') : t('tool.time.utc')}
                  </button>
                </Tooltip>
              ))}
            </div>
          </div>
          {isoError && (
            <ErrorBanner message={t('tool.time.isoInputError')} details={isoError} />
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
          {/* Basic Formats Section */}
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t('tool.time.basicFormats')}
            </h2>
          </div>
          <div className="grid gap-x-4 gap-y-1 p-4 sm:grid-cols-2">
            <TimeFormatItem
              label={t('tool.time.localTime')}
              value={derivedDate ? formatLocal(derivedDate) : '-'}
            />
            <TimeFormatItem
              label={t('tool.time.utc')}
              value={derivedDate ? derivedDate.toISOString() : '-'}
            />
            <TimeFormatItem
              label={t('tool.time.unixSeconds')}
              value={
                derivedDate
                  ? Math.floor(derivedDate.getTime() / 1000).toString()
                  : '-'
              }
            />
            <TimeFormatItem
              label={t('tool.time.unixMilliseconds')}
              value={derivedDate ? derivedDate.getTime().toString() : '-'}
            />
          </div>
        </div>
      </div>

      <GoogleAdsenseBlock />

      <div>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
          {/* Standard Formats Section */}
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t('tool.time.standardFormats')}
            </h2>
          </div>
          <div className="p-4 space-y-1">
            <TimeFormatItem
              label="RFC 2822"
              value={derivedDate ? derivedDate.toUTCString() : '-'}
            />
            <TimeFormatItem
              label="RFC 3339"
              value={derivedDate ? formatSeconds(derivedDate) : '-'}
            />
            <TimeFormatItem
              label="ISO 8601"
              value={derivedDate ? formatSeconds(derivedDate) : '-'}
            />
          </div>

          {/* Human Readable Formats Section */}
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-t border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t('tool.time.humanReadable')}
            </h2>
          </div>
          <div className="p-4 space-y-1">
            <TimeFormatItem
              label={t('tool.time.humanReadableGlobal')}
              value={
                derivedDate
                  ? format(derivedDate, `MMMM dd, yyyy${era}, hh:mm:ss a`)
                  : '-'
              }
            />
            <TimeFormatItem
              label={t('tool.time.humanReadableKorea')}
              value={derivedDate ? formatKorean(derivedDate) : '-'}
            />
            <TimeFormatItem
              label={t('tool.time.dayOfWeek')}
              value={
                derivedDate ? format(derivedDate, `EEEE, MMMM dd, yyyy${era}`) : '-'
              }
            />
          </div>

          {/* Timezone Formats Section */}
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-t border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t('tool.time.timezoneFormats')}
            </h2>
          </div>
          <div className="p-4 space-y-1">
            <TimeFormatItem
              label={`${t('tool.time.usEastern')} (${
                derivedDate
                  ? getTimezoneAbbr(derivedDate, 'America/New_York')
                  : 'EST/EDT'
              })`}
              value={
                derivedDate
                  ? formatZoned(derivedDate, 'America/New_York')
                  : '-'
              }
            />
            <TimeFormatItem
              label={`${t('tool.time.usPacific')} (${
                derivedDate
                  ? getTimezoneAbbr(derivedDate, 'America/Los_Angeles')
                  : 'PST/PDT'
              })`}
              value={
                derivedDate
                  ? formatZoned(derivedDate, 'America/Los_Angeles')
                  : '-'
              }
            />
            <TimeFormatItem
              label={`${t('tool.time.uk')} (${
                derivedDate
                  ? getTimezoneAbbr(derivedDate, 'Europe/London')
                  : 'GMT/BST'
              })`}
              value={
                derivedDate
                  ? formatZoned(derivedDate, 'Europe/London')
                  : '-'
              }
            />
            <TimeFormatItem
              label={`${t('tool.time.koreaJapan')} (${
                derivedDate
                  ? getTimezoneAbbr(derivedDate, 'Asia/Seoul')
                  : 'KST/JST'
              })`}
              value={
                derivedDate
                  ? formatZoned(derivedDate, 'Asia/Seoul')
                  : '-'
              }
            />
            <TimeFormatItem
              label={`${t('tool.time.china')} (${
                derivedDate
                  ? getTimezoneAbbr(derivedDate, 'Asia/Shanghai')
                  : 'CST'
              })`}
              value={
                derivedDate
                  ? formatZoned(derivedDate, 'Asia/Shanghai')
                  : '-'
              }
            />
          </div>
        </div>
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
