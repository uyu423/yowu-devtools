import { useId } from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from './controlStyles';
import { HelpTip } from './HelpTip';

interface SwitchProps {
  /** Name of the step or feature that it turns on */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Explanation behind a help button next to the label */
  help?: string;
  /** Only if the same text stands next to the switch, such as the title of a section */
  isLabelHidden?: boolean;
  disabled?: boolean;
  /** For layout only */
  className?: string;
}

/** Turns a step or a feature on. For an option of a result use `CheckboxWithLabel`. */
export function Switch({
  label,
  checked,
  onChange,
  help,
  isLabelHidden = false,
  disabled = false,
  className,
}: SwitchProps) {
  const id = useId();
  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <label
        id={`${id}-label`}
        htmlFor={id}
        className={cn(
          'inline-flex min-h-6 items-center gap-2 text-sm font-medium text-foreground select-none pointer-coarse:min-h-8',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        )}
      >
        <button
          type="button"
          role="switch"
          id={id}
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={cn(
            'inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border px-0.5',
            'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
            FOCUS_RING,
            checked
              ? 'justify-end border-accent bg-accent'
              : 'justify-start border-control bg-surface not-disabled:hover:bg-surface-hover'
          )}
        >
          <span
            className={cn(
              'size-4 rounded-full',
              checked ? 'bg-on-accent' : 'bg-control'
            )}
          />
        </button>
        <span
          className={cn(disabled && 'opacity-50', isLabelHidden && 'sr-only')}
        >
          {label}
        </span>
      </label>
      {help && <HelpTip content={help} labelId={`${id}-label`} />}
    </div>
  );
}
