import type { ReactNode } from 'react';
import { AlertTriangle, CircleAlert, Info, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type NoticeTone = 'info' | 'warning' | 'danger';

const TONES: Record<NoticeTone, { icon: LucideIcon; className: string }> = {
  info: {
    icon: Info,
    className: 'border-info-border bg-info-surface text-info-text',
  },
  warning: {
    icon: AlertTriangle,
    className: 'border-warning-border bg-warning-surface text-warning-text',
  },
  danger: {
    icon: CircleAlert,
    className: 'border-danger-border bg-danger-surface text-danger-text',
  },
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children?: ReactNode;
  /** `status` for a box that appears while the user works */
  role?: 'status';
  className?: string;
}

/** Box with something the user has to know. Errors use `ErrorBanner`. */
export function Notice({
  tone = 'warning',
  title,
  children,
  role,
  className,
}: NoticeProps) {
  const { icon: Icon, className: toneClassName } = TONES[tone];
  return (
    <div
      role={role}
      className={cn(
        'flex items-start gap-2 rounded-lg border px-3 py-2 text-sm',
        toneClassName,
        className
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
