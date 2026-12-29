import { useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Disclosure } from '@/components/ui/Disclosure';
import { Switch } from '@/components/ui/Switch';
import { cn } from '@/lib/utils';

interface PipelineStepProps {
  number: number;
  icon: LucideIcon;
  title: string;
  isEnabled?: boolean;
  /** Switches the step on or off. A step without it is always on. */
  onToggle?: (isEnabled: boolean) => void;
  children: ReactNode;
}

/** Step of a studio. Its settings open when it is switched on. */
export function PipelineStep({
  number,
  icon: Icon,
  title,
  isEnabled = true,
  onToggle,
  children,
}: PipelineStepProps) {
  /** What the user has opened or closed. Switching the step ends it. */
  const [choice, setChoice] = useState<{
    isEnabled: boolean;
    isOpen: boolean;
  } | null>(null);
  const isOpen = choice?.isEnabled === isEnabled ? choice.isOpen : isEnabled;

  return (
    <Disclosure
      className="rounded-none border-x-0 border-t-0"
      headingLevel={3}
      isOpen={isOpen}
      onToggle={(open) => setChoice({ isEnabled, isOpen: open })}
      title={
        <>
          <span
            className={cn(
              'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium',
              isEnabled ? 'bg-surface-selected text-link' : 'bg-surface-muted text-muted'
            )}
          >
            {number}
          </span>
          <Icon aria-hidden className="size-4 shrink-0 text-muted" />
          <span className={cn('min-w-0 flex-1', !isEnabled && 'text-muted')}>
            {title}
          </span>
        </>
      }
      actions={
        onToggle && (
          <Switch
            label={title}
            isLabelHidden
            checked={isEnabled}
            onChange={onToggle}
            className="mr-3"
          />
        )
      }
    >
      {/* The settings of a step that is off can be read, but not changed */}
      <fieldset disabled={!isEnabled} className="min-w-0 space-y-4">
        {children}
      </fieldset>
    </Disclosure>
  );
}
