import { useId, type ReactNode } from 'react';
import type { Tone } from '@/components/ui/Badge';
import { HelpTip } from '@/components/ui/HelpTip';
import { cn } from '@/lib/utils';

/** As many columns as fit: the width of the window says nothing about this one */
export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2">
      {children}
    </dl>
  );
}

const TONES: Partial<Record<Tone, string>> = {
  success: 'text-success-text',
  warning: 'text-warning-text',
  danger: 'text-danger-text',
};

interface StatProps {
  label: string;
  value: string;
  unit?: string;
  help?: string;
  /** Short remark below the value */
  note?: string;
  tone?: Tone;
}

/** One figure of the result, in a `StatGrid` */
export function Stat({ label, value, unit, help, note, tone }: StatProps) {
  const id = useId();
  const color = tone && TONES[tone];
  return (
    <div className="min-w-0 rounded-md bg-surface-muted px-3 py-2">
      <dt className="flex min-h-6 items-center gap-1 text-xs text-muted">
        <span id={id} className="min-w-0 [overflow-wrap:anywhere]">
          {label}
        </span>
        {help && <HelpTip content={help} labelId={id} />}
      </dt>
      {/* The unit moves to the next line before a number has to break */}
      <dd className="flex flex-wrap items-baseline gap-x-1 tabular-nums">
        <span
          className={cn(
            'min-w-0 text-lg font-semibold [overflow-wrap:anywhere]',
            color
          )}
        >
          {value}
        </span>
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </dd>
      {note && (
        <dd className={cn('text-xs', color ?? 'text-muted')}>{note}</dd>
      )}
    </div>
  );
}
