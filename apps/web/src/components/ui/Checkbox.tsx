import React, { useId } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from './controlStyles';
import { HelpTip } from './HelpTip';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** For layout only */
  className?: string;
  /** For a label outside. `CheckboxWithLabel` brings its own. */
  id?: string;
  'aria-label'?: string;
  /** The result of the change is still being calculated, see `useDeferredValue` in Text Diff */
  isLoading?: boolean;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  disabled = false,
  className,
  id,
  'aria-label': ariaLabel,
  isLoading = false,
}) => {
  const Icon = isLoading ? Loader2 : Check;
  return (
    <button
      type="button"
      role="checkbox"
      id={id}
      aria-label={ariaLabel}
      aria-checked={checked}
      aria-busy={isLoading}
      disabled={disabled || isLoading}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border',
        'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        FOCUS_RING,
        checked
          ? 'border-accent bg-accent text-on-accent'
          : 'border-control bg-surface text-muted not-disabled:hover:bg-surface-hover',
        className
      )}
    >
      {(checked || isLoading) && (
        <Icon
          aria-hidden
          strokeWidth={3}
          className={cn('size-3', isLoading && 'animate-spin')}
        />
      )}
    </button>
  );
};

interface CheckboxWithLabelProps
  extends Omit<CheckboxProps, 'id' | 'aria-label'> {
  label: React.ReactNode;
  /** Explanation behind a help button next to the label */
  help?: string;
}

export const CheckboxWithLabel: React.FC<CheckboxWithLabelProps> = ({
  label,
  help,
  className,
  ...checkboxProps
}) => {
  const id = useId();
  const isBlocked = checkboxProps.disabled || checkboxProps.isLoading;

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <label
        id={`${id}-label`}
        htmlFor={id}
        className={cn(
          'inline-flex min-h-6 items-center gap-2 text-sm text-foreground select-none pointer-coarse:min-h-8',
          isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'
        )}
      >
        <Checkbox {...checkboxProps} id={id} />
        <span className={isBlocked ? 'opacity-50' : undefined}>{label}</span>
      </label>
      {help && <HelpTip content={help} labelId={`${id}-label`} />}
    </div>
  );
};
