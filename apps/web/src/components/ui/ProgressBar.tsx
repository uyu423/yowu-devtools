import { useId } from 'react';
import { cn } from '@/lib/utils';

interface ProgressBarProps {
  label: string;
  /** Share that is done, from 0 to 100 */
  value: number;
  className?: string;
}

/** For work whose share is known. Otherwise use `Spinner`. */
export function ProgressBar({ label, value, className }: ProgressBarProps) {
  const id = useId();
  const percent = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div className={cn('space-y-1 text-sm', className)}>
      <div className="flex justify-between gap-2">
        <span id={id} className="text-foreground">
          {label}
        </span>
        <span aria-hidden className="tabular-nums text-muted">
          {percent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-labelledby={id}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full border border-control bg-surface-muted"
      >
        <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
