import type { ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';
import { iconButtonClasses, type ControlSize } from './controlStyles';

interface IconButtonProps
  extends Omit<ComponentProps<'button'>, 'children' | 'title' | 'aria-label'> {
  icon: LucideIcon;
  /** Name for screen readers and text on hover */
  label: string;
  size?: ControlSize;
  /** Fills the icon, for a star that is set */
  isFilled?: boolean;
}

/** Only for actions whose icon everybody knows. Others need a `Button` with text. */
export function IconButton({
  icon: Icon,
  label,
  size,
  isFilled,
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      title={label}
      className={iconButtonClasses(size, className)}
    >
      <Icon aria-hidden className={isFilled ? 'size-4 fill-current' : 'size-4'} />
    </button>
  );
}
