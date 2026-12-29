import type { ElementType, ReactNode } from 'react';
import { Power } from 'lucide-react';
import { Disclosure } from '@/components/ui/Disclosure';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';

interface PipelineStepProps {
  number: number;
  icon: ElementType;
  title: string;
  isEnabled: boolean;
  /** Switches the step on or off. A step without it is always on. */
  onToggleEnabled?: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  children: ReactNode;
  t: (key: string) => string;
}

/** Step of a studio: settings that open and close, and a switch for the step */
export function PipelineStep({
  number,
  icon: Icon,
  title,
  isEnabled,
  onToggleEnabled,
  isOpen,
  onToggleOpen,
  children,
  t,
}: PipelineStepProps) {
  return (
    // The group names the switch, which is only called "Enable" or "Disable"
    <div role="group" aria-label={title}>
      <Disclosure
        className="rounded-none border-x-0 border-t-0"
        headingLevel={3}
        isOpen={isOpen}
        onToggle={onToggleOpen}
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
          onToggleEnabled && (
            <IconButton
              icon={Power}
              label={isEnabled ? t('common.disable') : t('common.enable')}
              onClick={onToggleEnabled}
              className={cn('mr-2', isEnabled && 'text-success-text')}
            />
          )
        }
      >
        {children}
      </Disclosure>
    </div>
  );
}
