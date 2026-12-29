import type { ChangeEvent, ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import {
  FIELD_CLASSES,
  FIELD_HEIGHTS,
  type ControlSize,
} from './controlStyles';
import { useField } from './fieldContext';

/** For code, tokens and URLs: the keyboard must not change what is typed */
const CODE_ATTRIBUTES = {
  spellCheck: false,
  autoCapitalize: 'none',
  autoCorrect: 'off',
} as const;

interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  size?: ControlSize;
  /** The value is code, a token or a URL */
  isCode?: boolean;
  /** Removes spaces around a pasted value, where they can never be meant */
  trimsPaste?: boolean;
}

/**
 * Needs a `Field` around it, or an `aria-label` in a table of fields. No field of
 * the tools is something the browser knows about the user, so it fills in nothing.
 */
export function Input({
  size = 'md',
  isCode = false,
  trimsPaste = false,
  className,
  onChange,
  ...props
}: InputProps) {
  const { control } = useField();
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { inputType } = event.nativeEvent as InputEvent;
    // Pasting itself is not touched, so it works as everywhere
    if (trimsPaste && inputType === 'insertFromPaste') {
      event.target.value = event.target.value.trim();
    }
    onChange?.(event);
  };
  return (
    <input
      type="text"
      autoComplete="off"
      {...(isCode && CODE_ATTRIBUTES)}
      {...control}
      {...props}
      onChange={onChange && handleChange}
      className={cn('w-full', FIELD_CLASSES, FIELD_HEIGHTS[size], className)}
    />
  );
}

interface TextareaProps extends ComponentProps<'textarea'> {
  isCode?: boolean;
}

export function Textarea({
  isCode = false,
  className,
  ...props
}: TextareaProps) {
  const { control } = useField();
  return (
    <textarea
      rows={4}
      {...(isCode && CODE_ATTRIBUTES)}
      {...control}
      {...props}
      className={cn('w-full px-3 py-2', FIELD_CLASSES, className)}
    />
  );
}
