import { useId, type ReactNode } from 'react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from './Badge';
import { FOCUS_RING_INSET } from './controlStyles';
import { moveFocus } from './rovingFocus';

export interface Tab<T extends string> {
  value: T;
  label: string;
  /** Number of things in this view */
  count?: number;
}

interface TabsProps<T extends string> {
  /** Name of the list of tabs */
  label: string;
  tabs: readonly Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Actions at the right end of the row */
  actions?: ReactNode;
  /** Content of the selected tab */
  children: ReactNode;
  className?: string;
  panelClassName?: string;
}

/** Views of the same result. Options that change the result are no tabs. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  actions,
  children,
  className,
  panelClassName,
}: TabsProps<T>) {
  const id = useId();
  const { locale } = useOptionalI18n();
  const tabId = (tab: T) => `${id}-${tab}`;
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 border-b border-line">
        <div
          role="tablist"
          aria-label={label}
          className="flex flex-wrap"
          onKeyDown={(event) => moveFocus(event, 'tab')?.click()}
        >
          {tabs.map((tab) => {
            const isSelected = tab.value === value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                id={tabId(tab.value)}
                aria-selected={isSelected}
                aria-controls={isSelected ? `${id}-panel` : undefined}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onChange(tab.value)}
                className={cn(
                  '-mb-px inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-b-2 px-3',
                  'text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11',
                  FOCUS_RING_INSET,
                  isSelected
                    ? 'border-accent text-link'
                    : 'border-transparent text-muted hover:text-foreground'
                )}
              >
                {/* The space separates them in the name */}
                {tab.label}{' '}
                {tab.count !== undefined && (
                  <Badge>{formatNumber(tab.count, locale)}</Badge>
                )}
              </button>
            );
          })}
        </div>
        {actions}
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={tabId(value)}
        className={panelClassName}
      >
        {children}
      </div>
    </div>
  );
}
