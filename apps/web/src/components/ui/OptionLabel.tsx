import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { HelpTip } from './HelpTip';

interface OptionLabelProps {
  children: ReactNode;
  tooltip: string;
  className?: string;
}

/** Label or heading with a help button. For a single control use `Field` with `help`. */
export function OptionLabel({ children, tooltip, className }: OptionLabelProps) {
  const id = useId();
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <div id={id}>{children}</div>
      <HelpTip content={tooltip} labelId={id} />
    </div>
  );
}
