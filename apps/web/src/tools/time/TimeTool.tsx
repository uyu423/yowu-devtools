import { useMemo } from 'react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { RadioGroup } from '@/components/ui/RadioGroup';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToolSetup } from '@/hooks/useToolSetup';
import { BasicFormats, MoreFormats } from './components/TimeFormats';
import { DEFAULT_STATE, type TimeToolState } from './state';
import { formatEpochInput, formatIsoInput, readEpoch, readIso } from './utils';

export function TimeTool() {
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

        <BasicFormats date={derivedDate} />
      </div>

      <GoogleAdsenseBlock />

      <MoreFormats date={derivedDate} />
    </div>
  );
}
