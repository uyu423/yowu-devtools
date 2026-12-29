import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  /** Says what to do, not only that there is nothing */
  children: ReactNode;
  icon?: LucideIcon;
  /** One `Button`, for example with an example */
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  children,
  icon: Icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted',
        className
      )}
    >
      {Icon && <Icon aria-hidden className="size-6" />}
      <p className="max-w-prose">{children}</p>
      {action}
    </div>
  );
}
