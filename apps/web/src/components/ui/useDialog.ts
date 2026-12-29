import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { isTouchDevice } from '@/lib/touch';
import { getTabStops } from './focusable';

/** Open dialogs, topmost last. Only the topmost one reacts to the keyboard. */
const openDialogs: HTMLElement[] = [];

/**
 * Keyboard and focus behaviour of a modal dialog: moves the focus inside,
 * keeps Tab inside, closes with Escape and returns the focus to the opener.
 *
 * `Dialog`, `ConfirmDialog` and `Drawer` use it. Elsewhere attach the returned
 * ref to the element with `role="dialog"` and `tabIndex={-1}`. The native
 * <dialog> is not used because its top layer would cover toasts and tooltips,
 * which are rendered into the body.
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
        // One key press does one thing: it neither reaches the shortcuts of
        // the page nor ends the full screen mode of the browser
        event.stopPropagation();
        event.preventDefault();
        onClose();
      } else if (event.key === 'Tab') {
        const items = getTabStops(dialog);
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
    // Not with `autoFocus`: that would come before the opener is known
    const wanted = initialFocusRef?.current;
    // On a touch device a field would open the keyboard over the dialog
    const opensKeyboard =
      wanted?.matches('input, textarea') === true && isTouchDevice();
    (wanted && !opensKeyboard ? wanted : dialog).focus();

    return () => {
      openDialogs.splice(openDialogs.indexOf(dialog), 1);
      document.removeEventListener('keydown', listener);
      // Leave the focus alone if it has already moved somewhere else
      const active = document.activeElement;
      const focusIsLost = active === document.body || dialog.contains(active);
      if (!focusIsLost) return;
      if (opener instanceof HTMLElement) opener.focus();
      // "Clear all" is gone or disabled after it did its work
      if (document.activeElement !== opener) openDialogs.at(-1)?.focus();
    };
  }, [isOpen, initialFocusRef]);

  return dialogRef;
}
