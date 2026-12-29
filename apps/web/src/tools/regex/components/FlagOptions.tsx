import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { useI18n } from '@/hooks/useI18nHooks';
import type { Flag, RegexToolState } from '../state';

interface FlagOptionsProps {
  value: RegexToolState['flags'];
  onChange: (flags: RegexToolState['flags']) => void;
  /** Letters of the flags to offer */
  supportedFlags: string;
}

export function FlagOptions({
  value,
  onChange,
  supportedFlags,
}: FlagOptionsProps) {
  const { t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('tool.regex.flags')}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"
    >
      <OptionLabel
        tooltip={t('tool.regex.flagsTooltip')}
        className="font-medium"
      >
        {t('tool.regex.flags')}
      </OptionLabel>
      {[...supportedFlags].map((flag) => (
        <CheckboxWithLabel
          key={flag}
          label={flag}
          checked={value[flag as Flag] ?? false}
          onChange={(checked) => onChange({ ...value, [flag]: checked })}
        />
      ))}
    </div>
  );
}
