import { useGlobalKeyDown } from '@/hooks/useGlobalKeyDown';

interface StudioShortcuts {
  /** Ctrl+O or ⌘O */
  onOpen: () => void;
  /** Ctrl+Enter or ⌘Enter */
  onRun: () => void;
  /** Ctrl+Shift+R or ⌘⇧R */
  onReset: () => void;
}

export function useStudioShortcuts({ onOpen, onRun, onReset }: StudioShortcuts) {
  useGlobalKeyDown((event) => {
    if (!event.metaKey && !event.ctrlKey) return;
    let action: (() => void) | undefined;
    if (event.key === 'o') action = onOpen;
    else if (event.key === 'Enter') action = onRun;
    else if (event.shiftKey && event.key.toLowerCase() === 'r') action = onReset;
    if (!action) return;
    event.preventDefault();
    action();
  });
}
