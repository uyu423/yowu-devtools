/** The buttons and the handle that change the height of an EditorPanel */

import type { KeyboardEvent } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { IconButton } from '@/components/ui/IconButton';
import type { usePanelSize } from '@/hooks/usePanelSize';
import { cn } from '@/lib/utils';

/** Change per arrow key press, in pixels */
const KEYBOARD_STEP = 20;
/** Change per button click, in pixels */
const BUTTON_STEP = 60;

interface HeightProps {
  height: number;
  min: number;
  max: number;
  resizeTo: (height: number) => void;
}

// Not tab stops: the resize handle itself takes the arrow keys
export function ResizeButtons({
  height,
  min,
  max,
  resizeTo,
  isFloating,
}: HeightProps & {
  /** Over the editor, which has no header for them */
  isFloating: boolean;
}) {
  const { t } = useOptionalI18n();
  return (
    <div
      className={cn('flex', isFloating && 'absolute right-4 bottom-2 z-10 rounded-md bg-surface')}
    >
      <IconButton
        icon={ChevronUp}
        label={t('common.makeEditorShorter')}
        size="sm"
        tabIndex={-1}
        onClick={() => resizeTo(height - BUTTON_STEP)}
        disabled={height === min}
      />
      <IconButton
        icon={ChevronDown}
        label={t('common.makeEditorTaller')}
        size="sm"
        tabIndex={-1}
        onClick={() => resizeTo(height + BUTTON_STEP)}
        disabled={height === max}
      />
    </div>
  );
}

export function ResizeHandle({
  height,
  min,
  max,
  resizeTo,
  isResizing,
  dragHandlers,
}: HeightProps & {
  isResizing: boolean;
  dragHandlers: ReturnType<typeof usePanelSize>['dragHandlers'];
}) {
  const { t } = useOptionalI18n();
  const handleKeyDown = (e: KeyboardEvent) => {
    const heights: Record<string, number> = {
      ArrowUp: height - KEYBOARD_STEP,
      ArrowDown: height + KEYBOARD_STEP,
      Home: min,
      End: max,
    };
    if (!(e.key in heights)) return;
    e.preventDefault();
    resizeTo(heights[e.key]);
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="horizontal"
      aria-label={t('common.resizeEditor')}
      aria-valuenow={Math.round(height)}
      aria-valuemin={min}
      aria-valuemax={max}
      onKeyDown={handleKeyDown}
      className={cn(
        'group absolute right-0 bottom-0 left-0 flex h-2 cursor-row-resize items-center justify-center select-none',
        'transition-colors duration-150 hover:bg-surface-selected',
        FOCUS_RING_INSET,
        isResizing && 'bg-surface-selected'
      )}
      {...dragHandlers}
      title={t('common.dragToResize')}
    >
      <div
        className={cn(
          'h-1 w-16 rounded-full transition-colors duration-150 group-hover:bg-accent',
          isResizing ? 'bg-accent' : 'bg-control'
        )}
      />
    </div>
  );
}
