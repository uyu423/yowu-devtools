import type { ReactNode, Ref } from 'react';
import { AlertTriangle } from 'lucide-react';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { NumberField } from '@/components/ui/NumberField';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Switch } from '@/components/ui/Switch';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  getMaxConcurrency,
  HARD_LIMITS,
  isHighConcurrency,
  isHighRate,
  isHighRequestCount,
  isLongDuration,
} from '../limits';
import type { ApiBurstTestState } from '../types';

/** Texts that explain the selected option */
const LOAD_MODES = [
  { value: 'requests', hint: 'tooltip.loadModeRequests' },
  { value: 'duration', hint: 'tooltip.loadModeDuration' },
] as const;
const RATE_LIMITS = [
  { value: 'none', hint: 'tooltip.rateLimitNone' },
  { value: 'global', hint: 'tooltip.rateLimitGlobal' },
  { value: 'perWorker', hint: 'tooltip.rateLimitPerWorker' },
] as const;
const BODY_HANDLINGS = [
  { value: 'cancel', hint: 'bodyHandling.cancelDesc' },
  { value: 'stream', hint: 'bodyHandling.streamDesc' },
  { value: 'full', hint: 'bodyHandling.fullDesc' },
] as const;

function LoadWarning({ children }: { children: string }) {
  return (
    <p className="mt-1 flex items-start gap-1 text-xs text-warning-text">
      <AlertTriangle aria-hidden className="size-4 shrink-0" />
      {children}
    </p>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  help?: string;
  /** Key of the names of the options, without the value */
  labelKey: string;
  options: readonly { value: T; hint: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Settings of the selected option */
  children?: ReactNode;
}

function Choice<T extends string>({
  label,
  help,
  labelKey,
  options,
  value,
  onChange,
  disabled,
  children,
}: ChoiceProps<T>) {
  const { t } = useI18n();
  const selected = options.find((option) => option.value === value);
  return (
    <div className="space-y-1">
      {help ? (
        <OptionLabel tooltip={help} className="font-medium">
          {label}
        </OptionLabel>
      ) : (
        <p className="font-medium">{label}</p>
      )}
      <SegmentedControl
        size="sm"
        label={label}
        options={options.map((option) => ({
          value: option.value,
          label: t(`tool.apiBurstTest.${labelKey}.${option.value}`),
        }))}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      {selected && (
        <p className="text-xs text-muted">
          {t(`tool.apiBurstTest.${selected.hint}`)}
        </p>
      )}
      {children && <div className="pt-1">{children}</div>}
    </div>
  );
}

interface LoadModeFormProps {
  state: ApiBurstTestState;
  onChange: (part: Partial<ApiBurstTestState>) => void;
  /** What is wrong with the number of workers */
  concurrencyError?: string;
  concurrencyRef?: Ref<HTMLInputElement>;
  disabled?: boolean;
}

/** How many requests are sent, and how fast */
export function LoadModeForm({
  state,
  onChange,
  concurrencyError,
  concurrencyRef,
  disabled,
}: LoadModeFormProps) {
  const { t, locale } = useI18n();
  const { concurrency, useHttp2, loadMode, rateLimit, timeoutMs } = state;
  const maxConcurrency = getMaxConcurrency(useHttp2);
  const seconds = t('tool.apiBurstTest.seconds');

  return (
    <div className="space-y-4 text-sm">
      <Switch
        label={t('tool.apiBurstTest.http2Mode')}
        help={t('tool.apiBurstTest.tooltip.http2Mode')}
        checked={useHttp2}
        onChange={(isOn) =>
          onChange({
            useHttp2: isOn,
            // Without HTTP/2 fewer connections are possible
            concurrency: Math.min(concurrency, getMaxConcurrency(isOn)),
          })
        }
        disabled={disabled}
      />

      <div>
        <div className="flex items-start gap-3">
          <NumberField
            label={t('tool.apiBurstTest.concurrency')}
            help={t('tool.apiBurstTest.tooltip.concurrency')}
            hint={t('tool.apiBurstTest.concurrencyLimit').replace(
              '{n}',
              String(maxConcurrency)
            )}
            error={concurrencyError}
            min={1}
            max={maxConcurrency}
            value={concurrency}
            onChange={(next) => onChange({ concurrency: next })}
            disabled={disabled}
            inputRef={concurrencyRef}
            className="w-36 shrink-0"
          />
          <input
            type="range"
            aria-label={t('tool.apiBurstTest.concurrency')}
            min={1}
            max={maxConcurrency}
            value={Math.min(concurrency, maxConcurrency)}
            onChange={(event) =>
              onChange({ concurrency: Number(event.target.value) })
            }
            disabled={disabled}
            // In line with the field below its label
            className={cn(
              'mt-7 h-9 min-w-0 flex-1 cursor-pointer rounded-md accent-accent disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-11',
              FOCUS_RING
            )}
          />
        </div>
        {isHighConcurrency(concurrency, useHttp2) && (
          <LoadWarning>
            {t('tool.apiBurstTest.warning.highConcurrency')}
          </LoadWarning>
        )}
      </div>

      <Choice
        label={t('tool.apiBurstTest.loadMode')}
        labelKey="mode"
        options={LOAD_MODES}
        value={loadMode.type}
        onChange={(type) => onChange({ loadMode: { ...loadMode, type } })}
        disabled={disabled}
      >
        {loadMode.type === 'requests' ? (
          <>
            <NumberField
              label={t('tool.apiBurstTest.requestsCount')}
              hint={`${t('tool.apiBurstTest.maxRequests')} ${formatNumber(HARD_LIMITS.MAX_TOTAL_REQUESTS, locale)}`}
              min={1}
              max={HARD_LIMITS.MAX_TOTAL_REQUESTS}
              value={loadMode.n}
              onChange={(n) => onChange({ loadMode: { ...loadMode, n } })}
              disabled={disabled}
              className="w-36"
            />
            {isHighRequestCount(loadMode.n) && (
              <LoadWarning>
                {t('tool.apiBurstTest.warning.largeRequests')}
              </LoadWarning>
            )}
          </>
        ) : (
          <>
            <NumberField
              label={`${t('tool.apiBurstTest.duration')} (${seconds})`}
              hint={`${t('tool.apiBurstTest.maxDuration')} ${HARD_LIMITS.MAX_DURATION_MS / 1000}`}
              min={1}
              max={HARD_LIMITS.MAX_DURATION_MS / 1000}
              hasDecimals
              value={loadMode.durationMs / 1000}
              onChange={(value) =>
                onChange({
                  loadMode: { ...loadMode, durationMs: value * 1000 },
                })
              }
              disabled={disabled}
              className="w-36"
            />
            {isLongDuration(loadMode.durationMs) && (
              <LoadWarning>
                {t('tool.apiBurstTest.warning.longDuration')}
              </LoadWarning>
            )}
          </>
        )}
      </Choice>

      <Choice
        label={t('tool.apiBurstTest.rateLimit.label')}
        labelKey="rateLimit"
        options={RATE_LIMITS}
        value={rateLimit.type}
        onChange={(type) => onChange({ rateLimit: { ...rateLimit, type } })}
        disabled={disabled}
      >
        {rateLimit.type !== 'none' && (
          <>
            <NumberField
              label={`${t('tool.apiBurstTest.rateLimit.label')} (${t('tool.apiBurstTest.qps')})`}
              hint={`${t('tool.apiBurstTest.maxRequests')} ${formatNumber(HARD_LIMITS.MAX_QPS, locale)}`}
              min={1}
              max={HARD_LIMITS.MAX_QPS}
              hasDecimals
              value={rateLimit.qps}
              onChange={(qps) => onChange({ rateLimit: { ...rateLimit, qps } })}
              disabled={disabled}
              className="w-44"
            />
            {isHighRate(rateLimit.qps) && (
              <LoadWarning>
                {t('tool.apiBurstTest.warning.highQps')}
              </LoadWarning>
            )}
          </>
        )}
      </Choice>

      <NumberField
        label={`${t('tool.apiBurstTest.timeoutSeconds')} (${seconds})`}
        help={t('tool.apiBurstTest.tooltip.timeout')}
        min={HARD_LIMITS.MIN_TIMEOUT_MS / 1000}
        max={HARD_LIMITS.MAX_TIMEOUT_MS / 1000}
        hasDecimals
        value={timeoutMs / 1000}
        onChange={(value) => onChange({ timeoutMs: value * 1000 })}
        disabled={disabled}
        className="w-36"
      />

      <Choice
        label={t('tool.apiBurstTest.bodyHandling.label')}
        help={t('tool.apiBurstTest.tooltip.bodyHandling')}
        labelKey="bodyHandling"
        options={BODY_HANDLINGS}
        value={state.bodyHandling}
        onChange={(bodyHandling) => onChange({ bodyHandling })}
        disabled={disabled}
      />
    </div>
  );
}
