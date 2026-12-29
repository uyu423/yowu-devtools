import { useEffect, useEffectEvent, useState, type SyntheticEvent } from 'react';
import { safeLocalStorage } from '@/lib/safeStorage';

type Pointer = Pick<MouseEvent, 'clientX' | 'clientY'>;

interface PanelSizeOptions {
  /** Where the size is stored. Without it, the size is not remembered. */
  storageKey?: string;
  initialSize: number;
  min: number;
  max: number;
  /** Shown while dragging */
  cursor: 'col-resize' | 'row-resize';
  /** Size for a position of the mouse or finger */
  getSize: (pointer: Pointer) => number;
}

function readSize({ storageKey, initialSize, min, max }: PanelSizeOptions) {
  const stored = storageKey && safeLocalStorage.read(storageKey);
  const size = stored ? parseFloat(stored) : NaN;
  return size >= min && size <= max ? size : initialSize;
}

/**
 * Size of a panel that the user changes by dragging a handle, with keys or with
 * buttons. It is stored once, at the end of the action, and never when it opens.
 */
export function usePanelSize(options: PanelSizeOptions) {
  const { storageKey, min, max, cursor, getSize } = options;
  const [size, setSize] = useState(() => readSize(options));
  const [isDragging, setIsDragging] = useState(false);

  const save = (next: number) => {
    if (storageKey) safeLocalStorage.write(storageKey, String(next));
  };
  const clamp = (next: number) => Math.max(min, Math.min(max, next));

  const follow = useEffectEvent((pointer: Pointer) => {
    const next = clamp(getSize(pointer));
    setSize(next);
    return next;
  });
  const saveDragged = useEffectEvent(save);

  // The pointer leaves the handle while dragging, so the document has the listeners
  useEffect(() => {
    if (!isDragging) return;
    let dragged: number | undefined;
    const onMouseMove = (event: MouseEvent) => {
      dragged = follow(event);
    };
    const onTouchMove = (event: TouchEvent) => {
      dragged = follow(event.touches[0]);
    };
    const onEnd = () => {
      setIsDragging(false);
      if (dragged !== undefined) saveDragged(dragged);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onEnd);
    document.addEventListener('touchcancel', onEnd);
    // Dragging selects no text
    document.body.style.userSelect = 'none';
    document.body.style.cursor = cursor;
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', onEnd);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [isDragging, cursor]);

  const startDragging = (event: SyntheticEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  return {
    size,
    isDragging,
    /** For keys and buttons */
    resizeTo: (wanted: number) => {
      const next = clamp(wanted);
      if (next === size) return;
      setSize(next);
      save(next);
    },
    /** For the handle */
    dragHandlers: { onMouseDown: startDragging, onTouchStart: startDragging },
  };
}
