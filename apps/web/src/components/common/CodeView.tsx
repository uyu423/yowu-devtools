import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView } from '@codemirror/view';
import { useResolvedTheme } from '@/hooks/useThemeHooks';

interface CodeViewProps {
  text: string;
  /** Name for screen readers */
  label: string;
}

/** Read-only text with line numbers and lines that can be folded. Fills its parent. */
export function CodeView({ text, label }: CodeViewProps) {
  const isDark = useResolvedTheme() === 'dark';
  // A new array would configure the editor again on every render
  const extensions = useMemo(
    () => [
      EditorView.contentAttributes.of({
        'aria-label': label,
        'aria-readonly': 'true',
        // The keyboard can reach and scroll it
        tabindex: '0',
      }),
    ],
    [label]
  );
  return (
    <CodeMirror
      value={text}
      height="100%"
      theme={isDark ? oneDark : undefined}
      editable={false}
      extensions={extensions}
      basicSetup={{ lineNumbers: true, foldGutter: true }}
      className="h-full"
    />
  );
}
