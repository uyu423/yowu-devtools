import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import {
  FIELD_CLASSES,
  FIELD_HEIGHTS,
  type ControlSize,
} from './controlStyles';
import { useField } from './fieldContext';

interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  size?: ControlSize;
}

/** Needs a `Field` around it, or an `aria-label` in a table of fields */
export function Input({ size = 'md', className, ...props }: InputProps) {
  const { control } = useField();
  return (
    <input
      type="text"
      {...control}
      {...props}
      className={cn('w-full', FIELD_CLASSES, FIELD_HEIGHTS[size], className)}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  const { control } = useField();
  return (
    <textarea
      rows={4}
      {...control}
      {...props}
      className={cn('w-full px-3 py-2', FIELD_CLASSES, className)}
    />
  );
}
