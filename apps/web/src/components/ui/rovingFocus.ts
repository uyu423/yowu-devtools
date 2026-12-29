import type { KeyboardEvent } from 'react';

const STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * Arrow keys, Home and End for a group with one tab stop. Moves the focus to
 * the next element of the group that is not disabled and returns it.
 */
export function moveFocus(
  event: KeyboardEvent<HTMLElement>,
  role: 'tab' | 'radio' | 'menuitem' | 'option'
): HTMLElement | undefined {
  const isShortcut = event.ctrlKey || event.metaKey || event.altKey;
  if (isShortcut || event.nativeEvent.isComposing) return;
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      `[role="${role}"]:not(:disabled)`
    ),
  ];
  const current = items.indexOf(document.activeElement as HTMLElement);
  const step = STEPS[event.key];
  let target: HTMLElement | undefined;
  if (event.key === 'Home') target = items[0];
  else if (event.key === 'End') target = items.at(-1);
  else if (step) target = items[(current + step + items.length) % items.length];
  else return;
  event.preventDefault();
  target?.focus();
  return target;
}
