import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { ChevronDown, EllipsisVertical, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';
import { FOCUS_RING_INSET, type ControlSize } from './controlStyles';
import { IconButton } from './IconButton';
import { moveFocus } from './rovingFocus';

export interface MenuItem {
  label: string;
  onSelect: () => void;
  icon?: LucideIcon;
  isDanger?: boolean;
  disabled?: boolean;
}

interface MenuProps {
  /** Name of the button and of the menu */
  label: string;
  items: readonly MenuItem[];
  icon?: LucideIcon;
  /** Shows the label in the button, for actions that belong to one subject */
  hasText?: boolean;
  disabled?: boolean;
  size?: ControlSize;
  className?: string;
}

/** Two or more secondary actions behind one button */
export function Menu({
  label,
  items,
  icon = EllipsisVertical,
  hasText = false,
  disabled,
  size,
  className,
}: MenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    // Only closes the menu, not a dialog around it
    event.stopPropagation();
    event.preventDefault();
    close();
  });

  useEffect(() => {
    if (!isOpen) return;
    listRef.current
      ?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')
      ?.focus();
    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen]);

  const trigger = {
    ref: triggerRef,
    icon,
    size,
    disabled,
    'aria-haspopup': 'menu',
    'aria-expanded': isOpen,
    onClick: () => setIsOpen(!isOpen),
    onKeyDown: (event: ReactKeyboardEvent) => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      setIsOpen(true);
    },
  } as const;

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {hasText ? (
        <Button {...trigger}>
          {label}
          <ChevronDown aria-hidden className="size-4 shrink-0" />
        </Button>
      ) : (
        <IconButton {...trigger} label={label} />
      )}
      {isOpen && (
        <div
          ref={listRef}
          role="menu"
          aria-label={label}
          className="absolute top-full right-0 z-60 mt-1 min-w-40 rounded-md border border-line bg-surface py-1 shadow-lg"
          onKeyDown={(event) => {
            // The browser moves on from the button
            if (event.key === 'Tab') close();
            else moveFocus(event, 'menuitem');
          }}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              onClick={() => {
                // First, so that the action may move the focus elsewhere
                close();
                item.onSelect();
              }}
              className={cn(
                'flex min-h-9 w-full cursor-pointer items-center gap-2 px-3 text-left text-sm pointer-coarse:min-h-11',
                'transition-colors duration-150 not-disabled:hover:bg-surface-hover',
                'disabled:cursor-not-allowed disabled:opacity-50',
                FOCUS_RING_INSET,
                item.isDanger ? 'text-danger-text' : 'text-foreground'
              )}
            >
              {item.icon && <item.icon aria-hidden className="size-4 shrink-0" />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
