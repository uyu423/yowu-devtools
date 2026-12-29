import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONES: Record<Tone, string> = {
  neutral: 'border-line bg-surface-muted text-muted',
  info: 'border-info-border bg-info-surface text-info-text',
  success: 'border-success-border bg-success-surface text-success-text',
  warning: 'border-warning-border bg-warning-surface text-warning-text',
  danger: 'border-danger-border bg-danger-surface text-danger-text',
};

interface BadgeProps {
  children: ReactNode;
  /** The text must say the same: colour alone is not enough */
  tone?: Tone;
  className?: string;
}

/** Count, version, state or HTTP method */
export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm border px-1.5 text-xs font-medium tabular-nums',
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
