import { useState } from 'react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { Field } from './Field';
import { Input } from './Input';

interface NumberFieldProps {
  label: string;
  value: number;
  /** Only gets whole numbers from `min` to `max` */
  onChange: (value: number) => void;
  min: number;
  max: number;
  hint?: string;
  help?: string;
  className?: string;
}

/**
 * Whole number with limits. A valid number applies at once. Anything else stays in the
 * field as typed, and the limits are shown when the user leaves it.
 */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  hint,
  help,
  className,
}: NumberFieldProps) {
  const { t } = useOptionalI18n();
  /** The typed text, and the value that the tool has meanwhile */
  const [draft, setDraft] = useState<{ text: string; value: number } | null>(
    null
  );
  const [hasLeft, setHasLeft] = useState(false);
  // Changed elsewhere, for example by a reset
  if (draft && draft.value !== value) setDraft(null);

  const parse = (text: string) => {
    const number = /^\d+$/.test(text) ? Number(text) : NaN;
    return number >= min && number <= max ? number : null;
  };
  const text = draft?.text ?? String(value);
  const isInvalid = draft !== null && parse(draft.text) === null;

  return (
    <Field
      label={label}
      help={help}
      hint={hint}
      error={
        isInvalid && hasLeft
          ? t('common.numberRange')
              .replace('{min}', String(min))
              .replace('{max}', String(max))
          : undefined
      }
      className={className}
    >
      <Input
        type="number"
        min={min}
        max={max}
        value={text}
        onChange={(event) => {
          const typed = event.target.value;
          const next = parse(typed) ?? value;
          setHasLeft(false);
          setDraft({ text: typed, value: next });
          if (next !== value) onChange(next);
        }}
        onBlur={() => {
          if (isInvalid) setHasLeft(true);
          else setDraft(null);
        }}
      />
    </Field>
  );
}
