/** Elements a keyboard user can reach with Tab */
export const FOCUSABLE = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function isHidden(element: HTMLElement): boolean {
  // Visibility is inherited, so the element itself tells it for all ancestors
  if (getComputedStyle(element).visibility === 'hidden') return true;
  for (let e: Element | null = element; e; e = e.parentElement) {
    if (getComputedStyle(e).display === 'none') return true;
  }
  return false;
}

/**
 * The elements in a container at which Tab stops, in order. A selector alone
 * also finds hidden file inputs and options with `tabIndex={-1}`.
 */
export const getTabStops = (container: HTMLElement): HTMLElement[] =>
  [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) =>
      element.tabIndex >= 0 && !element.closest('[inert]') && !isHidden(element)
  );
