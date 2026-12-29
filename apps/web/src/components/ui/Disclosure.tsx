import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FOCUS_RING_INSET } from './controlStyles';

interface DisclosureProps {
  title: ReactNode;
  children: ReactNode;
  /** Short state next to the title, such as a `Badge` with a count */
  summary?: ReactNode;
  /** Controls next to the button, such as a switch */
  actions?: ReactNode;
  /** Makes the title a heading of this level */
  headingLevel?: 2 | 3 | 4;
  defaultOpen?: boolean;
  /** Together with `onToggle`: the parent knows whether it is open */
  isOpen?: boolean;
  onToggle?: (isOpen: boolean) => void;
  className?: string;
  contentClassName?: string;
}

/** A section that a button shows and hides. Not for the main input. */
export function Disclosure({
  title,
  children,
  summary,
  actions,
  headingLevel,
  defaultOpen = false,
  isOpen: controlledOpen,
  onToggle,
  className,
  contentClassName,
}: DisclosureProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? ownOpen;
  const id = useId();
  const Heading = headingLevel ? (`h${headingLevel}` as const) : 'div';

  const toggle = () => {
    setOwnOpen(!isOpen);
    onToggle?.(!isOpen);
  };

  return (
    <div className={cn('rounded-lg border border-line bg-surface', className)}>
      <div className="flex items-center gap-2">
        <Heading className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={isOpen ? id : undefined}
            onClick={toggle}
            className={cn(
              'flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-left',
              'text-sm font-semibold text-foreground transition-colors duration-150',
              'hover:bg-surface-hover pointer-coarse:min-h-11',
              FOCUS_RING_INSET
            )}
          >
            <ChevronDown
              aria-hidden
              className={cn('size-4 shrink-0 text-muted', !isOpen && '-rotate-90')}
            />
            {/* The space separates them in the name */}
            {title} {summary}
          </button>
        </Heading>
        {actions}
      </div>
      {isOpen && (
        <div id={id} className={cn('border-t border-line p-3', contentClassName)}>
          {children}
        </div>
      )}
    </div>
  );
}
