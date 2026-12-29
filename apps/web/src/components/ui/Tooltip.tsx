import React, {
  useState,
  useRef,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useCallback,
  useId,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { FOCUS_RING } from './controlStyles';
import { FOCUSABLE } from './focusable';

type Placement = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  /** Extra text. Touch does not show it unless `opensOnClick` is set. */
  content: string;
  children: React.ReactNode;
  className?: string;
  /** Preferred position - 'auto' will calculate, 'top'/'bottom'/'left'/'right' will force that direction */
  position?: 'auto' | Placement;
  /** Horizontal alignment (for top/bottom) - 'center' (default), 'left', or 'right' */
  align?: 'center' | 'left' | 'right';
  /** Set to false for sentences: they become a narrow block instead of one long line */
  nowrap?: boolean;
  /** Stays open after a click or tap, until the next one. For `HelpTip`. */
  opensOnClick?: boolean;
}

interface TooltipPosition {
  top: number;
  left: number;
  placement: Placement;
  arrowPosition: number;
}

/** Space between the target and the tooltip, and to the edge of the screen */
const MARGIN = 8;

const ARROWS: Record<
  Placement,
  { className: string; style: (offset: number) => React.CSSProperties }
> = {
  top: {
    className: 'border-t-inverse',
    style: (left) => ({ left, top: '100%', marginTop: '-1px' }),
  },
  bottom: {
    className: 'border-b-inverse',
    style: (left) => ({ left, bottom: '100%', marginBottom: '-1px' }),
  },
  left: {
    className: 'border-l-inverse',
    style: (top) => ({ top, left: '100%', marginLeft: '-1px' }),
  },
  right: {
    className: 'border-r-inverse',
    style: (top) => ({ top, right: '100%', marginRight: '-1px' }),
  },
};

/** Keeps `size` pixels from `start` on inside the screen */
const keepInside = (start: number, size: number, screen: number) => {
  if (start < MARGIN) return MARGIN;
  return start + size > screen - MARGIN ? screen - size - MARGIN : start;
};

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  className,
  position: preferredPosition = 'auto',
  align = 'center',
  nowrap = true,
  opensOnClick = false,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] =
    useState<TooltipPosition | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  /** Opened by a click, so moving the mouse away does not hide it */
  const isPinned = useRef(false);
  const tooltipId = useId();

  // Without a control inside or around it, the target itself has to take the
  // focus. Checked after each render because the children may change.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    if (trigger.querySelector(FOCUSABLE) || trigger.closest('a, button')) {
      trigger.removeAttribute('tabindex');
    } else {
      trigger.tabIndex = 0;
    }
  });

  // Screen readers read the description of the control that has the focus
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!isVisible || !trigger) return;
    const control = trigger.querySelector(FOCUSABLE) ?? trigger;
    const before = control.getAttribute('aria-describedby');
    control.setAttribute(
      'aria-describedby',
      before ? `${before} ${tooltipId}` : tooltipId
    );
    return () => {
      if (before) control.setAttribute('aria-describedby', before);
      else control.removeAttribute('aria-describedby');
    };
  }, [isVisible, tooltipId]);

  const calculatePosition = useCallback((): TooltipPosition | null => {
    if (!triggerRef.current) return null;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current?.getBoundingClientRect();
    const tooltipHeight = tooltipRect?.height || 40;
    const tooltipWidth = tooltipRect?.width || 100;

    const spaceAbove = triggerRect.top;
    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceLeft = triggerRect.left;
    const spaceRight = window.innerWidth - triggerRect.right;
    const neededWidth = tooltipWidth + MARGIN;
    const neededHeight = tooltipHeight + MARGIN;

    let placement: Placement;
    if (preferredPosition === 'auto') {
      placement =
        spaceAbove < neededHeight && spaceBelow > neededHeight
          ? 'bottom'
          : 'top';
    } else if (
      preferredPosition === 'right' &&
      spaceRight < neededWidth &&
      spaceLeft > neededWidth
    ) {
      placement = 'left';
    } else if (
      preferredPosition === 'left' &&
      spaceLeft < neededWidth &&
      spaceRight > neededWidth
    ) {
      placement = 'right';
    } else {
      placement = preferredPosition;
    }

    const centerX = triggerRect.left + triggerRect.width / 2;
    const centerY = triggerRect.top + triggerRect.height / 2;
    /** The arrow points at the center of the target, but stays on the tooltip */
    const arrowAt = (offset: number, size: number) =>
      Math.max(8, Math.min(offset - 4, size - 16));

    if (placement === 'left' || placement === 'right') {
      const top = keepInside(
        centerY - tooltipHeight / 2,
        tooltipHeight,
        window.innerHeight
      );
      const left =
        placement === 'left'
          ? triggerRect.left - tooltipWidth - MARGIN
          : triggerRect.right + MARGIN;
      return {
        top,
        left,
        placement,
        arrowPosition: arrowAt(centerY - top, tooltipHeight),
      };
    }

    const starts = {
      left: triggerRect.left,
      right: triggerRect.right - tooltipWidth,
      center: centerX - tooltipWidth / 2,
    };
    const left = keepInside(starts[align], tooltipWidth, window.innerWidth);
    const top =
      placement === 'top'
        ? triggerRect.top - tooltipHeight - MARGIN
        : triggerRect.bottom + MARGIN;
    return {
      top,
      left,
      placement,
      arrowPosition: arrowAt(centerX - left, tooltipWidth),
    };
  }, [preferredPosition, align]);

  useLayoutEffect(() => {
    if (!isVisible) return;

    let animationFrameId: number;

    const updatePosition = () => {
      const pos = calculatePosition();
      if (pos) {
        setTooltipPosition(pos);
      }
    };

    // Initial calculation
    updatePosition();

    // Recalculate after a frame
    animationFrameId = requestAnimationFrame(updatePosition);

    // Update position on scroll/resize
    const handleScrollResize = () => {
      animationFrameId = requestAnimationFrame(updatePosition);
    };

    window.addEventListener('scroll', handleScrollResize, true);
    window.addEventListener('resize', handleScrollResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('scroll', handleScrollResize, true);
      window.removeEventListener('resize', handleScrollResize);
    };
  }, [isVisible, calculatePosition]);

  const show = () => {
    setIsVisible(true);
  };

  const hide = () => {
    isPinned.current = false;
    setIsVisible(false);
    setTooltipPosition(null);
  };

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    // What the user has opened is closed before a dialog around it. What only
    // appeared must not swallow the key.
    if (isPinned.current) {
      event.stopPropagation();
      event.preventDefault();
    }
    hide();
  });
  const handleMouseDown = useEffectEvent((event: MouseEvent) => {
    if (!triggerRef.current?.contains(event.target as Node)) hide();
  });

  // On the page, because the focus may be elsewhere while the mouse is here
  useEffect(() => {
    if (!isVisible) return;
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    const onMouseDown = (event: MouseEvent) => handleMouseDown(event);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [isVisible]);

  const handleFocus = (event: React.FocusEvent) => {
    // Not after a mouse click, which also moves the focus
    if (event.target.matches(':focus-visible')) show();
  };

  const handleClick = () => {
    if (isPinned.current) return hide();
    isPinned.current = true;
    show();
  };

  const arrow = tooltipPosition && ARROWS[tooltipPosition.placement];

  return (
    <div
      ref={triggerRef}
      className={cn('relative inline-flex rounded-sm', FOCUS_RING, className)}
      onMouseEnter={show}
      onMouseLeave={() => isPinned.current || hide()}
      onFocus={handleFocus}
      onBlur={hide}
      onClick={opensOnClick ? handleClick : undefined}
    >
      {children}
      {isVisible &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            className={cn(
              'pointer-events-none fixed z-70 w-max rounded-md bg-inverse px-2 py-1 text-xs text-on-inverse shadow-lg',
              nowrap
                ? 'max-w-[calc(100vw-16px)]'
                : 'max-w-[min(24rem,calc(100vw-16px))]'
            )}
            style={{
              top: tooltipPosition?.top ?? -9999,
              left: tooltipPosition?.left ?? -9999,
              visibility: tooltipPosition ? 'visible' : 'hidden',
            }}
          >
            {content}
            {arrow && (
              <div
                className={cn(
                  'absolute border-4 border-transparent',
                  arrow.className
                )}
                style={arrow.style(tooltipPosition.arrowPosition)}
              />
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
