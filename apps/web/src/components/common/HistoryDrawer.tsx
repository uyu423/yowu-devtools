import { useState, type ReactNode } from 'react';
import { History, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FOCUS_RING, FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { Drawer } from '@/components/ui/Drawer';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

interface HistoryDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  title: string;
  /** Number of all entries */
  count: number;
  showLabel: string;
  hideLabel: string;
  searchLabel: string;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  /** Left out if there is nothing to clear */
  clear?: {
    label: string;
    question: string;
    warning: string;
    onConfirm: () => void;
  };
  /** `HistoryRow`s in lists, or an `EmptyState` */
  children: ReactNode;
}

/** Tab at the right edge of the page, and the list of requests that it opens */
export function HistoryDrawer({
  isOpen,
  onToggle,
  title,
  count,
  showLabel,
  hideLabel,
  searchLabel,
  searchTerm,
  onSearchChange,
  clear,
  children,
}: HistoryDrawerProps) {
  const { t } = useI18n();
  const [isClearing, setIsClearing] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        title={showLabel}
        className={cn(
          'fixed top-1/2 right-[env(safe-area-inset-right)] z-10 flex -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-l-lg',
          'border border-r-0 border-control bg-surface px-1.5 py-2 text-xs font-medium text-muted shadow-lg sm:px-2 sm:py-3',
          'transition-colors duration-150 hover:bg-surface-hover hover:text-foreground',
          FOCUS_RING
        )}
      >
        <History aria-hidden className="size-4" />
        <span className="writing-mode-vertical max-sm:sr-only">{title}</span>
        {count > 0 && <Badge>{count}</Badge>}
      </button>

      <Drawer
        isOpen={isOpen}
        onClose={onToggle}
        title={count > 0 ? `${title} (${count})` : title}
        closeLabel={hideLabel}
        headerActions={
          clear && (
            <Button variant="ghost" size="sm" onClick={() => setIsClearing(true)}>
              {clear.label}
            </Button>
          )
        }
      >
        <div className="space-y-4">
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              value={searchTerm}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchLabel}
              aria-label={searchLabel}
              isCode
              inputMode="search"
              enterKeyHint="search"
              className="px-9"
            />
            {searchTerm && (
              <IconButton
                icon={X}
                size="sm"
                label={t('common.clear')}
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-0.5 -translate-y-1/2"
              />
            )}
          </div>
          {children}
        </div>
        {clear && (
          <ConfirmDialog
            isOpen={isClearing}
            title={clear.question}
            message={clear.warning}
            confirmLabel={clear.label}
            onCancel={() => setIsClearing(false)}
            onConfirm={() => {
              clear.onConfirm();
              setIsClearing(false);
            }}
          />
        )}
      </Drawer>
    </>
  );
}

interface HistoryRowProps {
  onSelect: () => void;
  /** Inline elements only: they stand in a button */
  children: ReactNode;
  /** Icon buttons that are always visible */
  actions: ReactNode;
}

/** Entry in a <ul> of the drawer */
export const HistoryRow = ({ onSelect, children, actions }: HistoryRowProps) => (
  <li className="flex items-center gap-1 border-b border-line last:border-b-0">
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'min-w-0 flex-1 cursor-pointer rounded-md p-2 text-left text-sm',
        'transition-colors duration-150 hover:bg-surface-hover',
        FOCUS_RING_INSET
      )}
    >
      {children}
    </button>
    {actions}
  </li>
);
