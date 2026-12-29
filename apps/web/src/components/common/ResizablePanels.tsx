import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildUiKey } from '@/lib/storageKeys';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';

/** Change per arrow key press, in percent */
const KEYBOARD_STEP = 5;
/** Change per button click, in percent */
const BUTTON_STEP = 10;

/** Complete class names: Tailwind does not find composed ones */
const SPLIT = {
  lg: {
    root: 'lg:flex-row lg:gap-2',
    panel: 'lg:shrink-0',
    left: 'lg:w-[var(--left-panel-width)]',
    right: 'lg:w-[var(--right-panel-width)]',
    collapsed: 'lg:hidden',
    divider: 'lg:flex',
  },
  xl: {
    root: 'xl:flex-row xl:gap-2',
    panel: 'xl:shrink-0',
    left: 'xl:w-[var(--left-panel-width)]',
    right: 'xl:w-[var(--right-panel-width)]',
    collapsed: 'xl:hidden',
    divider: 'xl:flex',
  },
};

interface ResizablePanelsProps {
  /** Left panel content */
  leftPanel: React.ReactNode;
  /** Right panel content */
  rightPanel: React.ReactNode;
  /** Initial left panel width as percentage (0-100), default 50 */
  initialLeftWidth?: number;
  /** Minimum left panel width as percentage (0-100), default 20 */
  minLeftWidth?: number;
  /** Maximum left panel width as percentage (0-100), default 80 */
  maxLeftWidth?: number;
  /** Storage key for persisting panel width */
  storageKey?: string;
  /** Additional class names for the container */
  className?: string;
  /** Hide left panel and expand right panel to full width */
  expandRightPanel?: boolean;
  /** Smallest screen with both panels side by side. With the open sidebar, `lg` leaves only 736px. */
  splitFrom?: keyof typeof SPLIT;
}

/**
 * A resizable two-panel layout component.
 * From `splitFrom` on, panels are horizontal with a draggable divider.
 * Below, panels stack vertically without resizing.
 */
export const ResizablePanels: React.FC<ResizablePanelsProps> = ({
  leftPanel,
  rightPanel,
  initialLeftWidth = 50,
  minLeftWidth = 20,
  maxLeftWidth = 80,
  storageKey,
  className,
  expandRightPanel = false,
  splitFrom = 'lg',
}) => {
  const { t } = useOptionalI18n();
  const split = SPLIT[splitFrom];
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftWidth, setLeftWidth] = useState<number>(() => {
    if (storageKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem(buildUiKey(storageKey));
      if (stored) {
        const parsed = parseFloat(stored);
        if (!isNaN(parsed) && parsed >= minLeftWidth && parsed <= maxLeftWidth) {
          return parsed;
        }
      }
    }
    return initialLeftWidth;
  });
  const [isDragging, setIsDragging] = useState(false);

  // Save to localStorage when width changes
  useEffect(() => {
    if (storageKey && typeof window !== 'undefined') {
      localStorage.setItem(buildUiKey(storageKey), leftWidth.toString());
    }
  }, [leftWidth, storageKey]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const containerWidth = containerRect.width;
      const mouseX = e.clientX - containerRect.left;
      
      // Calculate percentage
      let newLeftWidth = (mouseX / containerWidth) * 100;
      
      // Clamp to min/max
      newLeftWidth = Math.max(minLeftWidth, Math.min(maxLeftWidth, newLeftWidth));
      
      setLeftWidth(newLeftWidth);
    },
    [isDragging, minLeftWidth, maxLeftWidth]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Add global mouse event listeners when dragging
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      // Prevent text selection while dragging
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Touch support
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging || !containerRef.current) return;

      const touch = e.touches[0];
      const containerRect = containerRef.current.getBoundingClientRect();
      const containerWidth = containerRect.width;
      const touchX = touch.clientX - containerRect.left;
      
      let newLeftWidth = (touchX / containerWidth) * 100;
      newLeftWidth = Math.max(minLeftWidth, Math.min(maxLeftWidth, newLeftWidth));
      
      setLeftWidth(newLeftWidth);
    },
    [isDragging, minLeftWidth, maxLeftWidth]
  );

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd);
    }

    return () => {
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, handleTouchMove, handleTouchEnd]);

  // Double-click to reset to initial width
  const handleDoubleClick = useCallback(() => {
    setLeftWidth(initialLeftWidth);
  }, [initialLeftWidth]);

  const resizeTo = (width: number) =>
    setLeftWidth(Math.max(minLeftWidth, Math.min(maxLeftWidth, width)));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const widths: Record<string, number> = {
      ArrowLeft: leftWidth - KEYBOARD_STEP,
      ArrowRight: leftWidth + KEYBOARD_STEP,
      Home: minLeftWidth,
      End: maxLeftWidth,
      Enter: initialLeftWidth,
    };
    if (!(e.key in widths)) return;
    e.preventDefault();
    resizeTo(widths[e.key]);
  };

  // Not a tab stop: the divider itself takes the arrow keys
  const renderButton = (
    label: string,
    Icon: typeof ChevronLeft,
    step: number,
    limit: number,
    position: string
  ) => (
    <button
      type="button"
      tabIndex={-1}
      onClick={() => resizeTo(leftWidth + step)}
      disabled={leftWidth === limit}
      aria-label={label}
      title={label}
      className={cn(
        'absolute left-1/2 z-10 -translate-x-1/2 cursor-pointer rounded-sm p-1 text-muted',
        'transition-colors duration-150 not-disabled:hover:bg-surface-hover',
        'disabled:cursor-not-allowed disabled:opacity-50',
        position
      )}
    >
      <Icon aria-hidden className="size-4" />
    </button>
  );

  // Calculate right panel width
  const rightWidth = 100 - leftWidth;

  // CSS custom property for dynamic panel widths. Each panel gives up half of the
  // space between them: divider (w-1.5) and two gaps (gap-2), 1.375rem in total
  const cssVars = {
    '--left-panel-width': `calc(${leftWidth}% - 0.6875rem)`,
    '--right-panel-width': `calc(${rightWidth}% - 0.6875rem)`,
  } as React.CSSProperties;

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-4 overflow-hidden',
        split.root,
        className
      )}
      style={expandRightPanel ? undefined : cssVars}
    >
      {/* Left Panel - On mobile: full width, On desktop: resizable */}
      <div
        className={cn(
          'flex min-h-0 flex-col',
          split.panel,
          expandRightPanel
            ? ['w-0 overflow-hidden opacity-0', split.collapsed]
            : ['w-full', split.left]
        )}
      >
        {leftPanel}
      </div>

      {/* Divider - Only visible on desktop when not expanded */}
      {!expandRightPanel && (
        <div className={cn('relative hidden w-1.5 shrink-0', split.divider)}>
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={t('common.resizePanels')}
            aria-valuenow={Math.round(leftWidth)}
            aria-valuemin={minLeftWidth}
            aria-valuemax={maxLeftWidth}
            onKeyDown={handleKeyDown}
            className={cn(
              'group flex w-full cursor-col-resize items-center justify-center rounded-sm select-none',
              'transition-colors duration-150 hover:bg-surface-selected',
              FOCUS_RING,
              isDragging && 'bg-surface-selected'
            )}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onDoubleClick={handleDoubleClick}
            title={t('common.dragToResizeOrReset')}
          >
            <div
              className={cn(
                'h-16 w-1 rounded-full transition-colors duration-150 group-hover:bg-accent',
                isDragging ? 'bg-accent' : 'bg-control'
              )}
            />
          </div>
          {/* Right above and below the 4rem grip, inside the gap between the panels */}
          {renderButton(
            t('common.moveDividerLeft'),
            ChevronLeft,
            -BUTTON_STEP,
            minLeftWidth,
            'bottom-[calc(50%+2.25rem)]'
          )}
          {renderButton(
            t('common.moveDividerRight'),
            ChevronRight,
            BUTTON_STEP,
            maxLeftWidth,
            'top-[calc(50%+2.25rem)]'
          )}
        </div>
      )}

      {/* Right Panel - On mobile: full width, On desktop: fills remaining space or full width when expanded */}
      <div
        className={cn(
          'flex min-h-0 w-full flex-col',
          split.panel,
          !expandRightPanel && split.right
        )}
      >
        {rightPanel}
      </div>
    </div>
  );
};
