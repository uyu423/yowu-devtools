import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ActionBarProps {
  /** Options, on the left */
  children?: ReactNode;
  /** Buttons, on the right. The primary one is the last. */
  actions?: ReactNode;
  className?: string;
}

/** Row between the input and the result. It wraps on small screens. */
export function ActionBar({ children, actions, className }: ActionBarProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-line bg-surface p-3 text-sm text-foreground',
        className
      )}
    >
      {children}
      {actions && (
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
