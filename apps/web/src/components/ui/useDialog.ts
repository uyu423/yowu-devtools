import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { FOCUSABLE } from './focusable';

/** Open dialogs, topmost last. Only the topmost one reacts to the keyboard. */
const openDialogs: HTMLElement[] = [];

/**
 * Keyboard and focus behaviour of a modal dialog: moves the focus inside,
 * keeps Tab inside, closes with Escape and returns the focus to the opener.
 *
 * Attach the returned ref to the element with `role="dialog"` and
 * `tabIndex={-1}`. The native <dialog> is not used because its top layer
 * would cover toasts and tooltips, which are rendered into the body.
 */
export function useDialog(
  isOpen: boolean,
  onClose: () => void,
  initialFocusRef?: RefObject<HTMLElement | null>
) {
  const dialogRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useEffectEvent(
    (event: KeyboardEvent, dialog: HTMLElement) => {
      if (event.isComposing || event.keyCode === 229) return;

      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      } else if (event.key === 'Tab') {
        const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
        const active = document.activeElement;
        const edge = event.shiftKey ? items[0] : items.at(-1);
        const leaves =
          active === edge ||
          !dialog.contains(active) ||
          (event.shiftKey && active === dialog);
        if (leaves) {
          event.preventDefault();
          (event.shiftKey ? items.at(-1) : items[0])?.focus();
        }
      }
    }
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    const opener = document.activeElement;
    const listener = (event: KeyboardEvent) => {
      if (openDialogs.at(-1) === dialog) handleKeyDown(event, dialog);
    };
    openDialogs.push(dialog);
    document.addEventListener('keydown', listener);
    (initialFocusRef?.current ?? dialog).focus();

    return () => {
      openDialogs.splice(openDialogs.indexOf(dialog), 1);
      document.removeEventListener('keydown', listener);
      // Leave the focus alone if it has already moved somewhere else
      const active = document.activeElement;
      const focusIsLost = active === document.body || dialog.contains(active);
      if (focusIsLost && opener instanceof HTMLElement) opener.focus();
    };
  }, [isOpen, initialFocusRef]);

  return dialogRef;
}
