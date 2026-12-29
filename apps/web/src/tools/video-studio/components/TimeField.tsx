import { useState } from 'react';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatTime, parseTime } from '../time';

interface TimeFieldProps {
  label: string;
  help?: string;
  /** In seconds, like the limits */
  value: number;
  min: number;
  max: number;
  /** Gets a time inside the limits, on Enter or when the user leaves the field */
  onChange: (time: number) => void;
  /** Shows the time in the preview when the field gets the focus or changes */
  onSeek: (time: number) => void;
  disabled?: boolean;
}

/** Time as text, for example "1:05.25". A text that is no time stays as typed. */
export function TimeField({
  label,
  help,
  value,
  min,
  max,
  onChange,
  onSeek,
  disabled,
}: TimeFieldProps) {
  const { t } = useI18n();
  /** The typed text, and the time that the tool has meanwhile */
  const [draft, setDraft] = useState<{
    text: string;
    value: number;
    isInvalid?: boolean;
  } | null>(null);
  // Changed elsewhere. Object.is, because a duration can be NaN.
  if (draft && !Object.is(draft.value, value)) setDraft(null);

  const apply = () => {
    // An unchanged text is less exact than the time it stands for
    if (!draft || draft.text === formatTime(value)) return setDraft(null);
    const time = draft.text.trim() ? parseTime(draft.text) : NaN;
    // The limits as the error shows them, which are rounded down to hundredths
    const isLowEnough = time <= max || time === parseTime(formatTime(max));
    if (time >= parseTime(formatTime(min)) && isLowEnough) {
      setDraft(null);
      onChange(time);
      onSeek(time);
    } else {
      setDraft({ ...draft, isInvalid: true });
    }
  };

  return (
    <Field
      label={label}
      help={help}
      error={
        draft?.isInvalid
          ? t('tool.videoStudio.timeRange')
              .replace('{min}', formatTime(min))
              .replace('{max}', formatTime(max))
          : undefined
      }
    >
      <Input
        value={draft?.text ?? formatTime(value)}
        placeholder="0:00.00"
        isCode
        trimsPaste
        disabled={disabled}
        onChange={(event) => setDraft({ text: event.target.value, value })}
        onFocus={() => onSeek(value)}
        onBlur={apply}
        onKeyDown={(event) => event.key === 'Enter' && apply()}
        className="font-mono"
      />
    </Field>
  );
}
