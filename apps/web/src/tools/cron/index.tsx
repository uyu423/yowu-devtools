/* eslint-disable react-refresh/only-export-components */
import React, { useMemo, useState } from 'react';
import type { ToolModule } from '@/tools/types';
import { ActionBar } from '@/components/common/ActionBar';
import { ToolHeader } from '@/components/common/ToolHeader';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { IssueList } from '@/components/common/IssueList';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { Disclosure } from '@/components/ui/Disclosure';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select, type SelectOption } from '@/components/ui/Select';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { useToolSetup } from '@/hooks/useToolSetup';
import { format, formatDistanceToNow } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { enUS as enUSLocale, ko, ja, zhCN, es } from 'date-fns/locale';
import { CronExpressionParser } from 'cron-parser';
import cronstrue from 'cronstrue';
// cronstrue locales
import 'cronstrue/locales/ko';
import 'cronstrue/locales/ja';
import 'cronstrue/locales/zh_CN';
import 'cronstrue/locales/es';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { useI18n } from '@/hooks/useI18nHooks';

// v1.3.2 imports
import type { CronToolState, CronSpec, ParsedCronField, CronWarning } from './types';
import { DEFAULT_CRON_STATE, CRON_SPECS } from './types';
import {
  parseCronExpression,
  normalizeCronExpression,
  detectCronSpec,
  expandMacro,
  toAwsFormat,
  getFieldOrder,
  usesSevenForSunday,
  withoutNames,
} from './parsers';
import {
  CronFieldError,
  DayFieldsError,
  getNextRuns,
  parseSchedule,
} from './parsers/schedule';

// Map our locale codes to cronstrue locale codes
const CRONSTRUE_LOCALE_MAP: Record<string, string> = {
  'en-US': 'en',
  'ko-KR': 'ko',
  'ja-JP': 'ja',
  'zh-CN': 'zh_CN',
  'es-ES': 'es',
};

// Map our locale codes to date-fns locale objects
const DATE_FNS_LOCALE_MAP: Record<string, typeof enUSLocale> = {
  'en-US': enUSLocale,
  'ko-KR': ko,
  'ja-JP': ja,
  'zh-CN': zhCN,
  'es-ES': es,
};

// Field type to i18n key mapping
const FIELD_I18N_MAP: Record<string, string> = {
  seconds: 'fieldSeconds',
  minutes: 'fieldMinutes',
  hours: 'fieldHours',
  dayOfMonth: 'fieldDom',
  month: 'fieldMonth',
  dayOfWeek: 'fieldDow',
  year: 'fieldYear',
};

// Spec options for dropdown
const SPEC_OPTIONS: { value: CronSpec; labelKey: string; descKey: string }[] = [
  { value: 'auto', labelKey: 'specAuto', descKey: 'specAutoDesc' },
  { value: 'unix', labelKey: 'specUnix', descKey: 'specUnixDesc' },
  { value: 'unix-seconds', labelKey: 'specUnixSeconds', descKey: 'specUnixSecondsDesc' },
  { value: 'quartz', labelKey: 'specQuartz', descKey: 'specQuartzDesc' },
  { value: 'aws', labelKey: 'specAws', descKey: 'specAwsDesc' },
  { value: 'k8s', labelKey: 'specK8s', descKey: 'specK8sDesc' },
  { value: 'jenkins', labelKey: 'specJenkins', descKey: 'specJenkinsDesc' },
];

// Helper to get current datetime string based on timezone
const getCurrentDateTimeString = (timezone: 'local' | 'utc'): string => {
  const now = new Date();
  if (timezone === 'utc') {
    return now.toISOString().slice(0, 16);
  }
  // Local time: format as YYYY-MM-DDTHH:mm
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

// The "From" field has no zone: it is a time in the selected timezone.
// Older saved values may be full ISO strings.
const getStartDate = (value: string | undefined, utc: boolean): Date => {
  const hasZone = /T.*(Z|[+-]\d{2}:?\d{2})$/i.test(value ?? '');
  const date = new Date(value && utc && !hasZone ? `${value}Z` : (value ?? NaN));
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

const describeField = (
  { raw, description }: ParsedCronField,
  t: (key: string) => string
): string => {
  if (!description) return raw.split(',').join(', ');
  return Object.entries(description.params ?? {}).reduce(
    (text, [name, value]) => text.replace(`{${name}}`, () => value),
    t(`tool.cron.fieldDescription.${description.code}`)
  );
};

const CronTool: React.FC = () => {
  const { locale } = useI18n();
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<CronToolState>('cron', 'cron', DEFAULT_CRON_STATE);

  const [showFieldBreakdown, setShowFieldBreakdown] = useState(false);

  // Parse cron expression using new parser infrastructure
  const parseResult = useMemo(() => {
    return parseCronExpression(state.expression, state.spec);
  }, [state.expression, state.spec]);

  // Calculate next runs and description
  const cronResult = useMemo(() => {
    if (!state.expression.trim()) {
      return {
        description: '',
        nextRuns: [] as Date[],
        error: t('tool.cron.pleaseEnterCron'),
        normalized: '',
        awsFormat: undefined as string | undefined,
        detectedSpec: 'unix' as CronSpec,
        fields: [] as ParsedCronField[],
        warnings: [] as CronWarning[],
      };
    }

    // Handle macros
    const { normalized } = normalizeCronExpression(state.expression);
    const expandedMacro = expandMacro(normalized, parseResult.detectedSpec);
    const effectiveExpression = expandedMacro || normalized;

    try {
      // Check field count based on spec
      const parts = effectiveExpression.trim().split(/\s+/);
      const detectedSpec = state.spec === 'auto' 
        ? detectCronSpec(state.expression) 
        : state.spec;
      
      // Determine expected field count
      let expectedMin = 5;
      let expectedMax = 5;
      const specInfo = CRON_SPECS[detectedSpec];
      if (Array.isArray(specInfo.fieldCount)) {
        [expectedMin, expectedMax] = specInfo.fieldCount;
      } else {
        expectedMin = expectedMax = specInfo.fieldCount;
      }

      // For hasSeconds option, override field count expectation
      const actualExpected =
        state.hasSeconds && detectedSpec !== 'jenkins' ? 6 : expectedMin;
      
      if (parts.length < expectedMin || parts.length > expectedMax) {
        if (state.spec !== 'auto' || parts.length !== actualExpected) {
          // Only error if not auto mode or field count doesn't match hasSeconds
          if (parts.length !== actualExpected) {
            throw new Error(
              t('tool.cron.expectedFields')
                .replace('{n}', String(actualExpected))
                .replace('{m}', String(parts.length))
            );
          }
        }
      }

      const utc = state.timezone === 'utc';
      const from = getStartDate(state.fromDateTime, utc);
      let runs: Date[] = [];
      let describedExpression = effectiveExpression;

      if (
        detectedSpec === 'quartz' ||
        detectedSpec === 'aws' ||
        detectedSpec === 'jenkins'
      ) {
        const schedule = parseSchedule(parts, detectedSpec);
        runs = getNextRuns(schedule, from, utc, state.nextCount);
        if (runs.length === 0) throw new Error(t('tool.cron.noUpcomingRuns'));
        describedExpression = Object.values(schedule.fields).join(' ');
      } else {
        // cron-parser would pick a new random time for H on every call
        const hashIndex = parts.findIndex((part) => /H/i.test(withoutNames(part)));
        if (hashIndex >= 0) {
          const order = getFieldOrder('auto', parts.length);
          throw new CronFieldError(order[hashIndex], parts[hashIndex]);
        }
        // cron-parser accepts 7 as Sunday, Kubernetes does not
        if (detectedSpec === 'k8s' && usesSevenForSunday(parts[4])) {
          throw new CronFieldError('dayOfWeek', parts[4]);
        }
        const expression = CronExpressionParser.parse(effectiveExpression, {
          currentDate: from,
          tz: utc ? 'UTC' : undefined,
        });
        for (let i = 0; i < state.nextCount; i++) {
          runs.push(expression.next().toDate());
        }
      }

      // Generate human-readable description with cronstrue
      const cronstrueLocale = CRONSTRUE_LOCALE_MAP[locale] || 'en';
      let description = '';
      try {
        description = cronstrue.toString(describedExpression, {
          use24HourTimeFormat: true,
          throwExceptionOnParseError: false,
          locale: cronstrueLocale,
          dayOfWeekStartIndexZero: detectedSpec !== 'quartz' && detectedSpec !== 'aws',
        });
      } catch {
        description = '';
      }

      // Get AWS format if applicable
      const awsFormat = toAwsFormat(effectiveExpression, detectedSpec);

      return {
        description,
        nextRuns: runs,
        error: '',
        normalized: effectiveExpression,
        awsFormat,
        detectedSpec,
        fields: parseResult.fields,
        warnings: parseResult.warnings,
      };
    } catch (error) {
      let message = (error as Error).message;
      if (error instanceof CronFieldError) {
        message = t('tool.cron.invalidField')
          .replace('{value}', () => error.value)
          .replace('{field}', t(`tool.cron.${FIELD_I18N_MAP[error.field]}`));
      } else if (error instanceof DayFieldsError) {
        message = t('tool.cron.warningDomDowExclusive');
      }
      return {
        description: '',
        nextRuns: [],
        error: message,
        normalized: effectiveExpression,
        awsFormat: undefined,
        detectedSpec: parseResult.detectedSpec,
        fields: [],
        warnings: [],
      };
    }
  }, [
    state.expression,
    state.hasSeconds,
    state.nextCount,
    state.timezone,
    state.spec,
    state.fromDateTime,
    t,
    locale,
    parseResult,
  ]);

  // Handle spec change
  const handleSpecChange = (newSpec: CronSpec) => {
    updateState({ spec: newSpec });
    // Auto-update hasSeconds based on spec
    if (newSpec === 'unix-seconds' || newSpec === 'quartz') {
      updateState({ hasSeconds: true });
    } else if (newSpec === 'unix' || newSpec === 'k8s' || newSpec === 'jenkins') {
      updateState({ hasSeconds: false });
    }
  };

  const { error, normalized, awsFormat, detectedSpec, fields } = cronResult;
  const shownSpec = state.spec === 'auto' ? detectedSpec : state.spec;
  const specOption = SPEC_OPTIONS.find(({ value }) => value === state.spec);

  const warningTexts: Record<CronWarning['type'], string> = {
    'dom-dow-or': 'warningDomDowOr',
    'dom-dow-exclusive':
      detectedSpec === 'aws' &&
      fields.filter(({ raw, type }) => raw === '*' && /^day/.test(type)).length === 2
        ? 'warningAwsDomDow'
        : 'warningDomDowExclusive',
    'jenkins-hash': 'warningJenkinsHash',
    'aws-tz': 'warningAwsTz',
    'k8s-tz': 'warningK8sTz',
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-3xl mx-auto">
      <ToolHeader
        title={t('tool.cron.title')}
        description={t('tool.cron.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        {/* Cron Expression Input */}
        <Field
          label={t('tool.cron.cronExpression')}
          hint={
            specOption && state.spec !== 'auto'
              ? t(`tool.cron.${specOption.descKey}`)
              : undefined
          }
        >
          <Input
            value={state.expression}
            onChange={(e) => updateState({ expression: e.target.value })}
            aria-invalid={error ? true : undefined}
            className="font-mono"
            placeholder="*/5 * * * *"
          />
        </Field>

        <ActionBar>
          {/* Spec dropdown */}
          <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.cron.specTooltip')}>
              {t('tool.cron.spec')}
            </OptionLabel>
            <Select
              label={t('tool.cron.spec')}
              value={state.spec}
              onChange={(val) => handleSpecChange(val as CronSpec)}
              options={SPEC_OPTIONS.map((opt) => ({
                value: opt.value,
                label: t(`tool.cron.${opt.labelKey}`),
              })) as SelectOption<CronSpec>[]}
              size="sm"
            />
          </div>

          {/* Include seconds checkbox */}
          <CheckboxWithLabel
            checked={state.hasSeconds}
            onChange={(checked) => updateState({ hasSeconds: checked })}
            disabled={state.spec === 'unix' || state.spec === 'k8s' || state.spec === 'jenkins'}
            useTransitionOnChange
            label={t('tool.cron.includeSeconds')}
            help={t('tool.cron.secondsTooltip')}
          />

          {/* Timezone */}
          <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.cron.timezoneTooltip')}>
              {t('tool.cron.timezone')}
            </OptionLabel>
            <Select
              label={t('tool.cron.timezone')}
              value={state.timezone}
              onChange={(val) => updateState({ timezone: val as CronToolState['timezone'] })}
              options={[
                { value: 'local', label: t('tool.time.local') },
                { value: 'utc', label: t('tool.time.utc') },
              ]}
              size="sm"
            />
          </div>

          {/* Next runs count */}
          <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.cron.nextRunsTooltip')}>
              {t('tool.cron.nextRuns')}
            </OptionLabel>
            <Select
              label={t('tool.cron.nextRuns')}
              value={String(state.nextCount)}
              onChange={(val) => updateState({ nextCount: Number(val) as 10 | 20 | 50 })}
              options={[
                { value: '10', label: t('tool.cron.items10') },
                { value: '20', label: t('tool.cron.items20') },
                { value: '50', label: t('tool.cron.items50') },
              ]}
              size="sm"
            />
          </div>

          {/* From datetime */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.cron.fromDateTimeTooltip')}>
              {t('tool.cron.fromDateTime')}
              <span className="ml-1 text-xs text-muted">
                ({state.timezone === 'utc' ? 'UTC' : t('tool.time.local')})
              </span>
            </OptionLabel>
            <Input
              type="datetime-local"
              aria-label={t('tool.cron.fromDateTime')}
              size="sm"
              className="w-auto"
              value={state.fromDateTime || getCurrentDateTimeString(state.timezone)}
              onChange={(e) => updateState({ fromDateTime: e.target.value || undefined })}
            />
            <Button
              size="sm"
              onClick={() => {
                const now = getCurrentDateTimeString(state.timezone);
                updateState({ fromDateTime: now });
              }}
            >
              {t('tool.cron.now')}
            </Button>
          </div>
        </ActionBar>

        {/* As high as a usual result, so that an error does not move the ad below */}
        <div className="flex min-h-52 flex-col gap-4">
          {error && (
            <ErrorBanner message={t('tool.cron.cronParsingError')} details={error} />
          )}

          {/* Human Readable Description */}
          {!error && (
            <Panel
              title={t('tool.cron.humanReadable')}
              summary={
                state.spec === 'auto' && (
                  <Badge>
                    {t('tool.cron.spec')}: {CRON_SPECS[detectedSpec].name}
                  </Badge>
                )
              }
              contentClassName="space-y-1 p-3"
            >
              <p className="text-lg font-semibold">{cronResult.description}</p>
              {detectedSpec === 'jenkins' && normalized.includes('H') && (
                <p className="text-muted">{t('tool.cron.jenkinsHashSample')}</p>
              )}
              {normalized !== state.expression.trim() && (
                <p className="text-muted">
                  {t('tool.cron.normalized')}:{' '}
                  <span className="font-mono text-foreground">{normalized}</span>
                </p>
              )}
              {awsFormat && (
                <p className="text-muted">
                  {t('tool.cron.awsFormat')}:{' '}
                  <span className="font-mono text-foreground">{awsFormat}</span>
                </p>
              )}
            </Panel>
          )}

          {/* Field Breakdown (collapsible) */}
          {!error && fields.length > 0 && (
            <Disclosure
              title={t('tool.cron.fieldBreakdown')}
              headingLevel={2}
              isOpen={showFieldBreakdown}
              onToggle={setShowFieldBreakdown}
              contentClassName="grid grid-cols-2 gap-3 text-sm md:grid-cols-3"
            >
              {fields.map((field, idx) => (
                <div key={idx} className="min-w-0 [overflow-wrap:anywhere]">
                  <div className="text-xs font-medium text-muted">
                    {t(`tool.cron.${FIELD_I18N_MAP[field.type]}`)}
                  </div>
                  <div className="font-mono text-foreground">{field.raw}</div>
                  <div className="text-xs text-muted">{describeField(field, t)}</div>
                  {field.hasSpecialTokens && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {field.specialTokens.map((token, tidx) => (
                        <Badge key={tidx} tone="info">
                          {token.symbol}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </Disclosure>
          )}

          <IssueList
            title={t('tool.cron.warnings')}
            issues={cronResult.warnings.map(({ type }) => ({
              id: type,
              text: t(`tool.cron.${warningTexts[type]}`),
            }))}
          />
        </div>
      </div>

      <GoogleAdsenseBlock />

      <div className="flex flex-col gap-4">
        {/* Next Scheduled Dates */}
        {!error && cronResult.nextRuns.length > 0 && (
          <Panel
            title={t('tool.cron.nextScheduledDates')}
            contentClassName=""
            summary={
              <span className="text-xs text-muted">
                {state.timezone === 'utc'
                  ? t('tool.time.utcTimezone')
                  : t('tool.time.localTimezone')}
              </span>
            }
            actions={
              <CopyButton
                size="sm"
                className="pointer-coarse:size-11"
                label={t('tool.cron.copyIso')}
                message={t('tool.cron.copiedNextRuns')}
                value={cronResult.nextRuns
                  .map((date) => date.toISOString())
                  .join('\n')}
              />
            }
          >
            <ul className="max-h-96 divide-y divide-line overflow-y-auto">
              {cronResult.nextRuns.map((date, idx) => (
                <li
                  key={idx}
                  className="flex flex-wrap justify-between gap-x-3 px-3 py-2"
                >
                  <span className="font-mono">
                    {state.timezone === 'utc'
                      ? formatInTimeZone(date, 'UTC', 'yyyy-MM-dd HH:mm:ss')
                      : format(date, 'yyyy-MM-dd HH:mm:ss')}
                  </span>
                  <span className="text-muted">
                    {formatDistanceToNow(date, {
                      addSuffix: true,
                      locale: DATE_FNS_LOCALE_MAP[locale] || enUSLocale,
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {/* Special tokens reference (show when Quartz/AWS/Jenkins) */}
        {['quartz', 'aws', 'jenkins'].includes(shownSpec) && (
          <Panel title={t('tool.cron.specialTokens')}>
            <ul className="space-y-1 text-muted">
              {shownSpec !== 'jenkins' && (
                <>
                  <li>{t('tool.cron.tokenQuestion')}</li>
                  <li>{t('tool.cron.tokenL')}</li>
                  <li>{t('tool.cron.tokenW')}</li>
                  <li>{t('tool.cron.tokenHash')}</li>
                </>
              )}
              {shownSpec === 'jenkins' && <li>{t('tool.cron.tokenH')}</li>}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
};

export const cronTool: ToolModule<CronToolState> = {
  defaultState: DEFAULT_CRON_STATE,
  Component: CronTool,
};
