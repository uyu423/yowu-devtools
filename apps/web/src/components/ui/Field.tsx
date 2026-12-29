import { useId, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FieldContext } from './fieldContext';
import { HelpTip } from './HelpTip';

interface FieldProps {
  label: string;
  /** One `Input`, `Textarea` or `Select` */
  children: ReactNode;
  /** What the user has to know to fill in the field */
  hint?: string;
  /** Takes the place of the hint and marks the control as invalid */
  error?: string;
  /** Background that is not needed to use the field, behind a help button */
  help?: string;
  className?: string;
}

/** Connects a control with its label, hint and error */
export function Field({
  label,
  children,
  hint,
  error,
  help,
  className,
}: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const labelId = `${id}-label`;
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <div className="flex items-center gap-1 text-sm font-medium text-foreground">
        <label id={labelId} htmlFor={id}>
          {label}
        </label>
        {help && <HelpTip content={help} labelId={labelId} />}
      </div>
      <FieldContext
        value={{
          labelId,
          control: {
            id,
            'aria-describedby': error || hint ? noteId : undefined,
            'aria-invalid': error ? true : undefined,
          },
        }}
      >
        {children}
      </FieldContext>
      {/* Always there, so that a new error is announced */}
      <div aria-live="polite">
        {error && (
          <p
            id={noteId}
            className="flex items-start gap-1 text-xs text-danger-text"
          >
            <CircleAlert aria-hidden className="size-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
      {hint && !error && (
        <p id={noteId} className="text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
