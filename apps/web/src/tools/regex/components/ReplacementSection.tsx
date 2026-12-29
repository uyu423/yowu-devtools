import { ResultPanel } from '@/components/common/ResultPanel';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Switch } from '@/components/ui/Switch';
import { useI18n } from '@/hooks/useI18nHooks';
import type { RegexToolState } from '../state';

interface ReplacementSectionProps {
  state: RegexToolState;
  onChange: (changes: Partial<RegexToolState>) => void;
  result: string;
  isResultTooLong: boolean;
  /** Whether the result belongs to what is entered now */
  isCurrent: boolean;
  isProcessing: boolean;
}

export function ReplacementSection({
  state,
  onChange,
  result,
  isResultTooLong,
  isCurrent,
  isProcessing,
}: ReplacementSectionProps) {
  const { t } = useI18n();
  // The g flag always replaces every match
  const replacesAll = state.flags.g || state.replaceMode === 'all';

  return (
    <>
      <div className="flex min-h-9 flex-wrap items-center gap-x-6 gap-y-2">
        <Switch
          label={t('tool.regex.replacementPreview')}
          checked={state.replacementEnabled}
          onChange={(replacementEnabled) => onChange({ replacementEnabled })}
        />
        {state.replacementEnabled && (
          <SegmentedControl
            label={t('tool.regex.replaceMode')}
            size="sm"
            value={replacesAll ? 'all' : 'first'}
            onChange={(replaceMode) => onChange({ replaceMode })}
            options={[
              {
                value: 'first',
                label: t('tool.regex.replaceFirst'),
                disabled: state.flags.g,
              },
              { value: 'all', label: t('tool.regex.replaceAll') },
            ]}
          />
        )}
      </div>
      {state.replacementEnabled && (
        <>
          <Field label={t('tool.regex.replacement')}>
            <Input
              value={state.replacement}
              onChange={(e) => onChange({ replacement: e.target.value })}
              placeholder={t('tool.regex.replacementPlaceholder')}
              isCode
              className="font-mono"
            />
          </Field>
          <ResultPanel
            title={t('tool.regex.replacementResult')}
            value={result}
            copyMessage={t('common.copiedToClipboard')}
            className="h-36"
            // In place of the result, so that the ad below does not move
            placeholder={
              isResultTooLong ? t('tool.regex.replacementTooLong') : undefined
            }
            status={isResultTooLong ? 'error' : 'default'}
            disabled={!isCurrent}
            isProcessing={isProcessing}
          />
        </>
      )}
    </>
  );
}
