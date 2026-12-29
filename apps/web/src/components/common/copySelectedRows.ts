import type { ClipboardEvent } from 'react';

/**
 * Copies the selected rows of a tree or text as plain text. The browser would add a line
 * break after every row, also inside values that are split because they are very long.
 */
export function copySelectedRows(event: ClipboardEvent<HTMLElement>) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  // A selection that goes on outside is left to the browser
  if (!event.currentTarget.contains(range.commonAncestorContainer)) return;

  const content = range.cloneContents();
  content.querySelectorAll('button').forEach((button) => button.remove());
  const rows = [...content.querySelectorAll<HTMLElement>('[data-row]')];
  const text = rows.map((row, index) => {
    const isNewLine = index > 0 && row.dataset.continued === undefined;
    return (isNewLine ? '\n' : '') + row.textContent;
  });
  event.clipboardData.setData(
    'text/plain',
    rows.length > 0 ? text.join('') : (content.textContent ?? '')
  );
  event.preventDefault();
}
