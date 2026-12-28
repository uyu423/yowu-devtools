import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';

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
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  dropdownClassName?: string;
  size?: 'sm' | 'md';
  /** Direction to open the dropdown */
  direction?: 'up' | 'down' | 'auto';
  /** Render custom trigger content */
  renderValue?: (option: SelectOption<T> | undefined) => React.ReactNode;
  /** Title for accessibility */
  title?: string;
}

export function Select<T extends string = string>({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
  triggerClassName,
  dropdownClassName,
  size = 'sm',
  direction = 'down',
  renderValue,
  title,
}: SelectProps<T>) {
  const { t } = useOptionalI18n();
  const [isOpen, setIsOpen] = useState(false);
  /** Option with the focus while the list is open */
  const [activeIndex, setActiveIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', time: 0 });
  const triggerId = useId();

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const items =
      listRef.current?.querySelectorAll<HTMLElement>('[role="option"]');
    items?.[activeIndex]?.focus();
  }, [isOpen, activeIndex]);

  // 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ESC 키로 닫기
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isImeEvent(event)) {
        // Only close the list, not a dialog around it
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown, true);
      return () =>
        document.removeEventListener('keydown', handleKeyDown, true);
    }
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

  const sizeClasses = {
    sm: 'px-2 py-1 text-sm',
    md: 'px-3 py-2 text-sm',
  };

  const dropdownPosition = direction === 'up' 
    ? 'bottom-full mb-1' 
    : 'top-full mt-1';

  return (
    <div className={cn('relative inline-block', className)} ref={dropdownRef}>
      {/* 트리거 버튼 */}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        onClick={() => (isOpen ? close() : openAt(startIndex))}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={cn(
          'flex items-center justify-between gap-2 rounded-md',
          'border border-gray-300 dark:border-gray-600',
          'bg-white dark:bg-gray-800',
          'text-gray-900 dark:text-gray-100',
          'hover:bg-gray-50 dark:hover:bg-gray-700',
          'focus:outline-none focus:ring-2 focus:ring-blue-500',
          'transition-colors cursor-pointer',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          sizeClasses[size],
          triggerClassName
        )}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="truncate">
          {renderValue
            ? renderValue(selectedOption)
            : selectedOption?.label ||
              (placeholder ?? t('common.selectPlaceholder'))}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-gray-500 dark:text-gray-400 shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* 드롭다운 메뉴 */}
      {isOpen && (
        <div
          ref={listRef}
          onKeyDown={handleKeyDown}
          className={cn(
            'absolute left-0 right-0 z-50',
            dropdownPosition,
            'bg-white dark:bg-gray-800',
            'border border-gray-200 dark:border-gray-700',
            'rounded-md shadow-lg',
            'py-1 overflow-hidden',
            'max-h-60 overflow-y-auto',
            'animate-in fade-in-0 zoom-in-95 duration-150',
            dropdownClassName
          )}
          role="listbox"
          aria-labelledby={triggerId}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              tabIndex={-1}
              onClick={() => handleSelect(option.value)}
              disabled={option.disabled}
              className={cn(
                'w-full flex items-center justify-between gap-2 text-sm',
                'text-left transition-colors',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500',
                sizeClasses[size],
                option.disabled
                  ? 'opacity-50 cursor-not-allowed'
                  : value === option.value
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              )}
              role="option"
              aria-selected={value === option.value}
            >
              <span className="truncate">{option.label}</span>
              {value === option.value && (
                <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

