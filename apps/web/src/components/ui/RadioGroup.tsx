import { useId } from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from './controlStyles';
import { HelpTip } from './HelpTip';
import { moveFocus } from './rovingFocus';

export interface RadioOption<T extends string = string> {
  value: T;
  label: string;
  /** Explanation behind a help button */
  help?: string;
  disabled?: boolean;
}

interface RadioGroupProps<T extends string = string> {
  /** Visible heading of the group */
  label: string;
  /** Explanation behind a help button next to the heading */
  help?: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly RadioOption<T>[];
  disabled?: boolean;
  /** For layout only */
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}

/** One of several options that need an explanation. Otherwise use `SegmentedControl`. */
export function RadioGroup<T extends string = string>({
  label,
  help,
  value,
  onChange,
  options,
  disabled = false,
  className,
  orientation = 'horizontal',
}: RadioGroupProps<T>) {
  const id = useId();
  const usable = options.filter((option) => !option.disabled);
  // Without a selected option the first one takes the focus
  const tabStop = (usable.find((option) => option.value === value) ?? usable[0])
    ?.value;

  return (
    <div
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      className={cn('flex flex-col gap-1', className)}
      onKeyDown={(event) => {
        const isRadio =
          (event.target as HTMLElement).getAttribute('role') === 'radio';
        if (isRadio) moveFocus(event, 'radio')?.click();
      }}
    >
      <div className="flex items-center gap-1 text-sm font-medium text-foreground">
        <span id={`${id}-label`}>{label}</span>
        {help && <HelpTip content={help} labelId={`${id}-label`} />}
      </div>
      <div
        className={cn(
          'flex flex-wrap gap-x-4 gap-y-1',
          orientation === 'vertical' && 'flex-col'
        )}
      >
        {options.map((option) => {
          const optionId = `${id}-${option.value}`;
          const isSelected = value === option.value;
          const isDisabled = disabled || option.disabled;
          return (
            <div key={option.value} className="inline-flex items-center gap-1">
              <label
                id={`${optionId}-label`}
                htmlFor={optionId}
                className={cn(
                  'inline-flex min-h-6 items-center gap-2 text-sm text-foreground select-none pointer-coarse:min-h-8',
                  isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                )}
              >
                <button
                  type="button"
                  role="radio"
                  id={optionId}
                  aria-checked={isSelected}
                  tabIndex={option.value === tabStop ? 0 : -1}
                  disabled={isDisabled}
                  onClick={() => isSelected || onChange(option.value)}
                  className={cn(
                    'inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full border',
                    'bg-surface transition-colors duration-150',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                    FOCUS_RING,
                    isSelected
                      ? 'border-accent'
                      : 'border-control not-disabled:hover:bg-surface-hover'
                  )}
                >
                  {isSelected && (
                    <span className="size-2 rounded-full bg-accent" />
                  )}
                </button>
                <span className={isDisabled ? 'opacity-50' : undefined}>
                  {option.label}
                </span>
              </label>
              {option.help && (
                <HelpTip
                  content={option.help}
                  labelId={`${optionId}-label`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
