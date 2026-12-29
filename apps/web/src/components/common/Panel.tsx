import { useId, type ReactNode } from 'react';
import { HelpTip } from '@/components/ui/HelpTip';
import { cn } from '@/lib/utils';

interface PanelProps {
  children: ReactNode;
  /** Heading in the header. Without it there is no header. */
  title?: string;
  /** 3 for a part of a section that has its own `h2` */
  headingLevel?: 2 | 3;
  /** Explanation behind a help button next to the heading */
  help?: string;
  /** Short state next to the heading, such as a `Badge` with a count */
  summary?: ReactNode;
  /** Buttons of size `sm` at the right end of the header */
  actions?: ReactNode;
  /** For layout only */
  className?: string;
  /** Padding and scrolling of the content. Default: `p-3`. */
  contentClassName?: string;
}

/** Box around a result or a group of options. Do not put a panel into a panel. */
export function Panel({
  children,
  title,
  headingLevel = 2,
  help,
  summary,
  actions,
  className,
  contentClassName = 'p-3',
}: PanelProps) {
  const id = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-lg border border-line bg-surface text-sm text-foreground',
        className
      )}
    >
      {title && (
        <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 rounded-t-lg border-b border-line bg-surface-muted px-3">
          {/* The padding shows only when the buttons wrap below the heading */}
          <Heading id={id} className="py-1.5 text-sm font-semibold">
            {title}
          </Heading>
          {help && <HelpTip content={help} labelId={id} position="bottom" />}
          {summary}
          {actions && (
            <div className="ml-auto flex flex-wrap items-center gap-1">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={cn('min-h-0 flex-1', contentClassName)}>{children}</div>
    </div>
  );
}
