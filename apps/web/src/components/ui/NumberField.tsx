import { useState, type Ref } from 'react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { Field } from './Field';
import { Input } from './Input';

interface NumberFieldProps {
  label: string;
  value: number;
  /** Only gets numbers from `min` to `max` */
  onChange: (value: number) => void;
  min: number;
  max: number;
  /** Also accept numbers such as 2.5 */
  hasDecimals?: boolean;
  hint?: string;
  help?: string;
  /** What is wrong with a valid number, for example next to another setting */
  error?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

/**
 * Number with limits. A valid number applies at once. Anything else stays in the field
 * as typed, and the limits are shown when the user leaves it.
 */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  hasDecimals = false,
  hint,
  help,
  error,
  disabled,
  inputRef,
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

  const format = hasDecimals ? /^\d*\.?\d+$/ : /^\d+$/;
  const parse = (text: string) => {
    const number = format.test(text) ? Number(text) : NaN;
    return number >= min && number <= max ? number : null;
  };
  const text = draft?.text ?? String(value);
  const isInvalid = draft !== null && parse(draft.text) === null;
  const rangeKey = hasDecimals ? 'common.decimalRange' : 'common.numberRange';

  return (
    <Field
      label={label}
      help={help}
      hint={hint}
      error={
        isInvalid && hasLeft
          ? t(rangeKey)
              .replace('{min}', String(min))
              .replace('{max}', String(max))
          : error
      }
      className={className}
    >
      <Input
        ref={inputRef}
        type="number"
        inputMode={hasDecimals ? 'decimal' : 'numeric'}
        min={min}
        max={max}
        step={hasDecimals ? 'any' : undefined}
        value={text}
        disabled={disabled}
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
