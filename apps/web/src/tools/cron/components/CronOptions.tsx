import { ActionBar } from '@/components/common/ActionBar';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { Select, type SelectOption } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { getCurrentDateTimeString } from '../evaluate';
import { SPEC_OPTIONS } from '../labels';
import { changeSpec, type CronToolState } from '../state';
import type { CronSpec } from '../types';

export function CronOptions({
  state,
  onChange,
}: {
  state: CronToolState;
  onChange: (patch: Partial<CronToolState>) => void;
}) {
  const { t } = useI18n();
  return (
    <ActionBar>
      <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
        <OptionLabel tooltip={t('tool.cron.specTooltip')}>
          {t('tool.cron.spec')}
        </OptionLabel>
        <Select
          label={t('tool.cron.spec')}
          value={state.spec}
          onChange={(val) => onChange(changeSpec(val as CronSpec))}
          options={SPEC_OPTIONS.map((opt) => ({
            value: opt.value,
            label: t(`tool.cron.${opt.labelKey}`),
          })) as SelectOption<CronSpec>[]}
          size="sm"
        />
      </div>

      <CheckboxWithLabel
        checked={state.hasSeconds}
        onChange={(checked) => onChange({ hasSeconds: checked })}
        disabled={state.spec === 'unix' || state.spec === 'k8s' || state.spec === 'jenkins'}
        label={t('tool.cron.includeSeconds')}
        help={t('tool.cron.secondsTooltip')}
      />

      <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
        <OptionLabel tooltip={t('tool.cron.timezoneTooltip')}>
          {t('tool.cron.timezone')}
        </OptionLabel>
        <Select
          label={t('tool.cron.timezone')}
          value={state.timezone}
          onChange={(val) => onChange({ timezone: val as CronToolState['timezone'] })}
          options={[
            { value: 'local', label: t('tool.time.local') },
            { value: 'utc', label: t('tool.time.utc') },
          ]}
          size="sm"
        />
      </div>

      <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
        <OptionLabel tooltip={t('tool.cron.nextRunsTooltip')}>
          {t('tool.cron.nextRuns')}
        </OptionLabel>
        <Select
          label={t('tool.cron.nextRuns')}
          value={String(state.nextCount)}
          onChange={(val) => onChange({ nextCount: Number(val) as 10 | 20 | 50 })}
          options={[
            { value: '10', label: t('tool.cron.items10') },
            { value: '20', label: t('tool.cron.items20') },
            { value: '50', label: t('tool.cron.items50') },
          ]}
          size="sm"
        />
      </div>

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
          onChange={(e) => onChange({ fromDateTime: e.target.value || undefined })}
        />
        <Button
          size="sm"
          onClick={() => onChange({ fromDateTime: getCurrentDateTimeString(state.timezone) })}
        >
          {t('tool.cron.now')}
        </Button>
      </div>
    </ActionBar>
  );
}
