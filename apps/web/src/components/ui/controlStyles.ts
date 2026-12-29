import { cn } from '@/lib/utils';

/** Focus ring of every control */
export const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Focus ring of an element that fills a box with hidden overflow */
export const FOCUS_RING_INSET =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';

/**
 * Focus ring of the label of a file input. The input before it has the classes
 * `peer sr-only`: with `hidden` the keyboard could not reach it.
 */
export const PEER_FOCUS_RING =
  'peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-focus';

const BUTTON = cn(
  'inline-flex items-center justify-center gap-2 rounded-md border text-sm font-medium',
  'cursor-pointer transition-colors duration-150',
  'disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:cursor-wait',
  FOCUS_RING
);

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ControlSize = 'sm' | 'md';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-primary text-on-primary not-disabled:hover:bg-primary-hover',
  secondary:
    'border-control bg-surface text-foreground not-disabled:hover:bg-surface-hover',
  ghost:
    'border-transparent text-muted not-disabled:hover:bg-surface-hover not-disabled:hover:text-foreground',
  danger:
    'border-transparent bg-danger text-on-primary not-disabled:hover:bg-danger-hover',
};

/** Minimum heights: a long text wraps and makes the button higher */
const SIZES: Record<ControlSize, string> = {
  sm: 'min-h-8 px-3 py-1',
  md: 'min-h-9 px-4 py-1.5 pointer-coarse:min-h-11',
};

interface ButtonLook {
  variant?: ButtonVariant;
  size?: ControlSize;
}

/** Look of a button, also for a link that stands next to buttons */
export const buttonClasses = (
  { variant = 'secondary', size = 'md' }: ButtonLook = {},
  className?: string
) => cn(BUTTON, VARIANTS[variant], SIZES[size], className);

/** Look of a button that shows only an icon */
export const iconButtonClasses = (
  size: ControlSize = 'md',
  className?: string
) =>
  cn(
    BUTTON,
    VARIANTS.ghost,
    size === 'sm' ? 'size-8' : 'size-9 pointer-coarse:size-11',
    'shrink-0',
    className
  );

/** Look of fields and of the button of a select */
export const FIELD_CLASSES = cn(
  'min-w-0 rounded-md border border-control bg-surface text-sm text-foreground',
  'pointer-coarse:text-base placeholder:text-muted placeholder:opacity-100',
  'transition-colors duration-150 aria-invalid:border-danger-border',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  FOCUS_RING
);

export const FIELD_HEIGHTS: Record<ControlSize, string> = {
  sm: 'h-8 px-2',
  md: 'h-9 px-3 pointer-coarse:h-11',
};
