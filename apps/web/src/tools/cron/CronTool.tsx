import { useMemo, useState } from 'react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { IssueList } from '@/components/common/IssueList';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Badge } from '@/components/ui/Badge';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useToolSetup } from '@/hooks/useToolSetup';
import { useI18n } from '@/hooks/useI18nHooks';
import { CronOptions } from './components/CronOptions';
import { FieldBreakdown } from './components/FieldBreakdown';
import { NextRuns } from './components/NextRuns';
import { evaluateCron, type CronProblem } from './evaluate';
import { FIELD_LABEL_KEYS, SPEC_OPTIONS } from './labels';
import { DEFAULT_STATE, type CronToolState } from './state';
import { CRON_SPECS, type CronWarning } from './types';

function describeProblem(problem: CronProblem, t: (key: string) => string): string {
  switch (problem.type) {
    case 'empty':
      return t('tool.cron.pleaseEnterCron');
    case 'fieldCount':
      return t('tool.cron.expectedFields')
        .replace('{n}', String(problem.expected))
        .replace('{m}', String(problem.actual));
    case 'noRuns':
      return t('tool.cron.noUpcomingRuns');
    case 'field':
      return t('tool.cron.invalidField')
        .replace('{value}', () => problem.value)
        .replace('{field}', t(`tool.cron.${FIELD_LABEL_KEYS[problem.field]}`));
    case 'dayFields':
      return t('tool.cron.warningDomDowExclusive');
    case 'other':
      return problem.message;
  }
}

export function CronTool() {
  const { locale } = useI18n();
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<CronToolState>('cron', 'cron', DEFAULT_STATE);

  const [showFieldBreakdown, setShowFieldBreakdown] = useState(false);

  const { expression, spec, hasSeconds, nextCount, timezone, fromDateTime } = state;
  // Only these fields: another change of the state must not move "now"
  const result = useMemo(
    () =>
      evaluateCron(
        { expression, spec, hasSeconds, nextCount, timezone, fromDateTime },
        locale
      ),
    [expression, spec, hasSeconds, nextCount, timezone, fromDateTime, locale]
  );

  const { problem, normalized, awsFormat, detectedSpec, fields, nextRuns } = result;
  const error = problem ? describeProblem(problem, t) : '';
  const shownSpec = spec === 'auto' ? detectedSpec : spec;
  const specOption = SPEC_OPTIONS.find(({ value }) => value === spec);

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
        <Field
          label={t('tool.cron.cronExpression')}
          hint={
            specOption && spec !== 'auto' ? t(`tool.cron.${specOption.descKey}`) : undefined
          }
        >
          <Input
            value={expression}
            onChange={(e) => updateState({ expression: e.target.value })}
            aria-invalid={error ? true : undefined}
            isCode
            className="font-mono"
            placeholder="*/5 * * * *"
          />
        </Field>

        <CronOptions state={state} onChange={updateState} />

        {/* As high as a usual result, so that an error does not move the ad below */}
        <div className="flex min-h-52 flex-col gap-4">
          {error && (
            <ErrorBanner message={t('tool.cron.cronParsingError')} details={error} />
          )}

          {!error && (
            <Panel
              title={t('tool.cron.humanReadable')}
              summary={
                spec === 'auto' && (
                  <Badge>
                    {t('tool.cron.spec')}: {CRON_SPECS[detectedSpec].name}
                  </Badge>
                )
              }
              contentClassName="space-y-1 p-3"
            >
              <p className="text-lg font-semibold">{result.description}</p>
              {detectedSpec === 'jenkins' && normalized.includes('H') && (
                <p className="text-muted">{t('tool.cron.jenkinsHashSample')}</p>
              )}
              {normalized !== expression.trim() && (
                <p className="text-muted">
                  {t('tool.cron.normalized')}:{' '}
                  <span translate="no" className="font-mono text-foreground">
                    {normalized}
                  </span>
                </p>
              )}
              {awsFormat && (
                <p className="text-muted">
                  {t('tool.cron.awsFormat')}:{' '}
                  <span translate="no" className="font-mono text-foreground">
                    {awsFormat}
                  </span>
                </p>
              )}
            </Panel>
          )}

          {!error && fields.length > 0 && (
            <FieldBreakdown
              fields={fields}
              isOpen={showFieldBreakdown}
              onToggle={setShowFieldBreakdown}
            />
          )}

          <IssueList
            title={t('tool.cron.warnings')}
            issues={result.warnings.map(({ type }) => ({
              id: type,
              text: t(`tool.cron.${warningTexts[type]}`),
            }))}
          />
        </div>
      </div>

      <GoogleAdsenseBlock />

      <div className="flex flex-col gap-4">
        {!error && nextRuns.length > 0 && <NextRuns runs={nextRuns} timezone={timezone} />}

        {/* The special tokens of Quartz, AWS and Jenkins */}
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
}
