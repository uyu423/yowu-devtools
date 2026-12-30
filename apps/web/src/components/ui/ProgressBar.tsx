import { useId } from 'react';

interface ProgressBarProps {
  label: string;
  /** Share that is done, from 0 to 100 */
  value: number;
}

/** For work whose share is known. Otherwise use `Spinner`. */
export function ProgressBar({ label, value }: ProgressBarProps) {
  const id = useId();
  const percent = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div className="space-y-1 text-sm">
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
