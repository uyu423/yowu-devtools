import type { ComponentProps, MouseEvent } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import {
  buttonClasses,
  type ButtonVariant,
  type ControlSize,
} from './controlStyles';

interface ButtonProps extends ComponentProps<'button'> {
  /** One `primary` per page or dialog. `danger` deletes or stops something. */
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Stands before the text. The spinner takes its place, so the width stays. */
  icon?: LucideIcon;
  /** Shows a spinner and ignores clicks, but keeps the focus */
  isLoading?: boolean;
}

export function Button({
  variant,
  size,
  icon,
  isLoading = false,
  onClick,
  className,
  children,
  ...props
}: ButtonProps) {
  const Icon = isLoading ? Loader2 : icon;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Also stops a submit button from sending its form again
    if (isLoading) event.preventDefault();
    else onClick?.(event);
  };
  return (
    <button
      type="button"
      {...props}
      onClick={handleClick}
      aria-busy={isLoading || undefined}
      aria-disabled={isLoading || undefined}
      className={buttonClasses({ variant, size }, className)}
    >
      {Icon && (
        <Icon
          aria-hidden
          className={isLoading ? 'size-4 shrink-0 animate-spin' : 'size-4 shrink-0'}
        />
      )}
      {children}
    </button>
  );
}
