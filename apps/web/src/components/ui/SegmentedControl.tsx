import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_RING, type ControlSize } from './controlStyles';

export interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

interface SegmentedControlProps<T extends string> {
  /** Name of the group: what the options decide */
  label: string;
  options: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: ControlSize;
  disabled?: boolean;
  className?: string;
}

/** One of 2 to 4 short options that change the result at once */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'md',
  disabled = false,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex flex-wrap items-center gap-1', className)}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            disabled={disabled || option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border',
              'text-sm font-medium transition-colors duration-150',
              'disabled:cursor-not-allowed disabled:opacity-50',
              FOCUS_RING,
              size === 'sm'
                ? 'min-h-8 px-3 py-1'
                : 'min-h-9 px-4 py-1.5 pointer-coarse:min-h-11',
              isSelected
                ? 'border-accent bg-surface-selected text-link'
                : 'border-control bg-surface text-muted not-disabled:hover:bg-surface-hover'
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
