import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Check, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import {
  FIELD_CLASSES,
  FIELD_HEIGHTS,
  FOCUS_RING_INSET,
  type ControlSize,
} from './controlStyles';
import { useField } from './fieldContext';

/** Pause in ms after which typed letters start a new search */
const TYPING_PAUSE = 500;

/** The key belongs to an input method (Korean, Japanese, Chinese) */
const isImeEvent = (event: KeyboardEvent) =>
  event.isComposing || event.keyCode === 229;

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  /** Name if there is no `Field` around it */
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  /** For layout only */
  className?: string;
  size?: ControlSize;
  /** Direction to open the dropdown */
  direction?: 'up' | 'down';
  /** Stands before the value */
  icon?: LucideIcon;
  /** An option got the focus or the mouse, for example to load it in advance */
  onHighlight?: (value: T) => void;
}

export function Select<T extends string = string>({
  value,
  onChange,
  options,
  label,
  placeholder,
  disabled = false,
  className,
  size = 'sm',
  direction = 'down',
  icon: Icon,
  onHighlight,
}: SelectProps<T>) {
  const { t } = useOptionalI18n();
  const { control, labelId: fieldLabelId } = useField();
  const [isOpen, setIsOpen] = useState(false);
  /** Option with the focus while the list is open */
  const [activeIndex, setActiveIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', time: 0 });
  const ownId = useId();
  const triggerId = control.id ?? ownId;
  const valueId = `${ownId}-value`;
  // The trigger refers to itself for its aria-label. Its name is the label and
  // the current value, such as "Indent 2 spaces".
  const labelId = label ? triggerId : fieldLabelId;

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const items =
      listRef.current?.querySelectorAll<HTMLElement>('[role="option"]');
    items?.[activeIndex]?.focus();
  }, [isOpen, activeIndex]);

  // A click elsewhere and Escape close the list
  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isImeEvent(event)) {
        // Only close the list, not a dialog around it
        event.stopPropagation();
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleSelect = (newValue: T) => {
    onChange(newValue);
    close();
  };

  /** Indexes of the options that can be chosen */
  const enabled = [...options.keys()].filter((i) => !options[i].disabled);
  const startIndex =
    enabled.find((i) => options[i].value === value) ?? enabled[0] ?? -1;

  const openAt = (index: number) => {
    setActiveIndex(index);
    setIsOpen(true);
  };

  /** Finds the option for the letters typed so far */
  const findTyped = (key: string, time: number) => {
    const isSameSearch = time - typed.current.time < TYPING_PAUSE;
    const text = (isSameSearch ? typed.current.text : '') + key.toLowerCase();
    typed.current = { text, time };

    const current = isOpen ? activeIndex : startIndex;
    /** Searches from an index to the end, then from the beginning */
    const find = (prefix: string, from: number) => {
      const matches = enabled.filter((i) =>
        options[i].label.toLowerCase().startsWith(prefix)
      );
      return matches.find((i) => i >= from) ?? matches[0];
    };

    // More letters refine the current match, the first one looks further
    if (text.length === 1) return find(text, current + 1);
    const isRepeated = [...text].every((letter) => letter === text[0]);
    return (
      find(text, current) ??
      (isRepeated ? find(text[0], current + 1) : undefined)
    );
  };

  // Enter and Space are left to the buttons, which turn them into clicks
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (isImeEvent(event.nativeEvent)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === 'Tab') {
      // The browser moves on from the trigger
      if (isOpen) close();
      return;
    }

    let target: number | undefined;
    if (event.key === 'Home') {
      target = enabled[0];
    } else if (event.key === 'End') {
      target = enabled.at(-1);
    } else if (event.key === 'ArrowDown') {
      target = isOpen ? enabled.find((i) => i > activeIndex) : startIndex;
    } else if (event.key === 'ArrowUp') {
      target = isOpen
        ? enabled.filter((i) => i < activeIndex).at(-1)
        : startIndex;
    } else if (event.key.length === 1 && event.key !== ' ') {
      target = findTyped(event.key, event.timeStamp);
    } else {
      return;
    }

    event.preventDefault();
    if (target !== undefined) openAt(target);
  };

  return (
    <div className={cn('relative inline-block max-w-full min-w-0', className)} ref={dropdownRef}>
      {/* 트리거 버튼 */}
      <button
        {...control}
        ref={triggerRef}
        id={triggerId}
        type="button"
        onClick={() => (isOpen ? close() : openAt(startIndex))}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2',
          FIELD_CLASSES,
          FIELD_HEIGHTS[size],
          'not-disabled:hover:bg-surface-hover'
        )}
        aria-label={label}
        aria-labelledby={labelId && `${labelId} ${valueId}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {Icon && <Icon aria-hidden className="size-4 shrink-0 text-muted" />}
        <span
          id={valueId}
          title={selectedOption?.label}
          className="min-w-0 flex-1 truncate text-left"
        >
          {selectedOption?.label ||
            (placeholder ?? t('common.selectPlaceholder'))}
        </span>
        <ChevronDown
          aria-hidden
          className={cn('size-4 shrink-0 text-muted', isOpen && 'rotate-180')}
        />
      </button>

      {/* 드롭다운 메뉴 */}
      {isOpen && (
        <div
          ref={listRef}
          onKeyDown={handleKeyDown}
          className={cn(
            'absolute right-0 left-0 z-60 max-h-60 overflow-y-auto overscroll-contain',
            'rounded-md border border-line bg-surface py-1 shadow-lg',
            direction === 'up' ? 'bottom-full mb-1' : 'top-full mt-1'
          )}
          role="listbox"
          aria-label={label}
          aria-labelledby={label ? undefined : (labelId ?? triggerId)}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              tabIndex={-1}
              onClick={() => handleSelect(option.value)}
              onFocus={() => onHighlight?.(option.value)}
              onPointerEnter={() => onHighlight?.(option.value)}
              disabled={option.disabled}
              className={cn(
                'flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 px-3 py-1 text-left text-sm',
                'transition-colors duration-150 pointer-coarse:min-h-11',
                'disabled:cursor-not-allowed disabled:opacity-50',
                FOCUS_RING_INSET,
                value === option.value
                  ? 'bg-surface-selected text-link'
                  : 'text-foreground not-disabled:hover:bg-surface-hover'
              )}
              role="option"
              aria-selected={value === option.value}
            >
              <span className="min-w-0 break-words">{option.label}</span>
              {value === option.value && (
                <Check aria-hidden className="size-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

