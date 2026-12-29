import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { EditorView, Decoration, ViewPlugin } from '@codemirror/view';
import type { DecorationSet } from '@codemirror/view';
import { oneDark } from '@codemirror/theme-one-dark';
import { ChevronDown, ChevronUp, CircleAlert, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFileLoader, type FileSource } from '@/hooks/useFileLoader';
import { useResolvedTheme } from '@/hooks/useThemeHooks';
import { Button } from '@/components/ui/Button';
import { FOCUS_RING_INSET } from '@/components/ui/controlStyles';
import { HelpTip } from '@/components/ui/HelpTip';
import { IconButton } from '@/components/ui/IconButton';
import { buildUiKey } from '@/lib/storageKeys';
import { useOptionalI18n } from '@/components/i18n/useOptionalI18n';

/** Change per arrow key press, in pixels */
const KEYBOARD_STEP = 20;
/** Change per button click, in pixels */
const BUTTON_STEP = 60;

// We'll add more extensions later based on mode
interface HighlightRange {
  from: number;
  to: number;
  className: string;
}

interface EditorPanelProps {
  value: string;
  onChange?: (val: string) => void;
  mode?: 'json' | 'text' | 'yaml';
  readOnly?: boolean;
  className?: string;
  placeholder?: string;
  /** Shown in the header, and the name of the editor */
  title?: string;
  /** Name of the editor if its title stands elsewhere */
  label?: string;
  /** Explanation behind a help button next to the title */
  titleTooltip?: string;
  /** `error` also shows an icon and a text in the header */
  status?: 'default' | 'error';
  /** Buttons of size `sm` at the right end of the header */
  actions?: React.ReactNode;
  /** Adds a button to the header that opens a file. The whole panel takes a dropped one. */
  file?: FileSource;
  highlights?: HighlightRange[]; // For regex highlighting
  /** Enable vertical resizing of the editor */
  resizable?: boolean;
  /** Minimum height when resizable (in pixels), default 100 */
  minHeight?: number;
  /** Maximum height when resizable (in pixels), default 800 */
  maxHeight?: number;
  /** Storage key for persisting height */
  heightStorageKey?: string;
}

// Color mapping for highlights
const getHighlightColor = (className: string, isDark: boolean): string => {
  // Match colors
  if (className.includes('yellow')) {
    return isDark ? '#713f12' : '#fef08a';
  }
  // Group colors
  if (className.includes('blue')) {
    return isDark ? '#1e3a8a' : '#bfdbfe';
  }
  if (className.includes('green')) {
    return isDark ? '#14532d' : '#bbf7d0';
  }
  if (className.includes('purple')) {
    return isDark ? '#581c87' : '#e9d5ff';
  }
  if (className.includes('pink')) {
    return isDark ? '#831843' : '#fce7f3';
  }
  if (className.includes('indigo')) {
    return isDark ? '#312e81' : '#c7d2fe';
  }
  if (className.includes('red')) {
    return isDark ? '#7f1d1d' : '#fecaca';
  }
  if (className.includes('orange')) {
    return isDark ? '#7c2d12' : '#fed7aa';
  }
  return isDark ? '#713f12' : '#fef08a'; // default yellow
};

// Create highlight extension
const createHighlightExtension = (highlights: HighlightRange[], isDark: boolean) => {
  // Create a plugin that updates decorations when highlights change
  const highlightPlugin = ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      private highlights: HighlightRange[];
      private isDark: boolean;

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      constructor(_view: EditorView) {
        this.highlights = highlights;
        this.isDark = isDark;
        this.decorations = this.buildDecorations();
      }

      update() {
        // Rebuild decorations when highlights change
        const newDecos = this.buildDecorations();
        if (newDecos.size !== this.decorations.size || 
            newDecos !== this.decorations) {
          this.decorations = newDecos;
          return true;
        }
        return false;
      }

      buildDecorations(): DecorationSet {
        if (this.highlights.length === 0) {
          return Decoration.none;
        }
        const decos = this.highlights.map(({ from, to, className }) => {
          const bgColor = getHighlightColor(className, this.isDark);
          const isBold = className.includes('font-semibold');
          
          return Decoration.mark({
            attributes: {
              // The text colour of the dark editor theme is too weak on some of them
              style: `color: var(--color-foreground); background-color: ${bgColor}; ${isBold ? 'font-weight: 600;' : ''}`,
            },
          }).range(from, to);
        });
        return Decoration.set(decos);
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );

  return highlightPlugin;
};

export const EditorPanel: React.FC<EditorPanelProps> = ({ 
  value, 
  onChange, 
  mode = 'text', 
  readOnly = false,
  className,
  placeholder,
  title,
  label = title,
  titleTooltip,
  status = 'default',
  actions,
  file,
  highlights = [],
  resizable = false,
  minHeight = 100,
  maxHeight = 800,
  heightStorageKey,
}) => {
  const { t } = useOptionalI18n();
  const titleId = React.useId();
  const {
    inputRef,
    isDragging,
    isLoading,
    limits,
    openDialog,
    onChoose,
    onDragOver,
    onDragLeave,
    onDrop,
  } = useFileLoader(file ?? {});
  const resolvedTheme = useResolvedTheme();
  const isDark = resolvedTheme === 'dark';
  const editorContainerRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [editorHeight, setEditorHeight] = React.useState<string>('100%');
  
  // Resizable state
  const [panelHeight, setPanelHeight] = React.useState<number>(() => {
    if (resizable && heightStorageKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem(buildUiKey(heightStorageKey));
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed >= minHeight && parsed <= maxHeight) {
          return parsed;
        }
      }
    }
    // Default height from className or fallback
    return 192; // 12rem = 192px (h-48)
  });
  const [isResizing, setIsResizing] = React.useState(false);

  // Save height to localStorage
  React.useEffect(() => {
    if (resizable && heightStorageKey && typeof window !== 'undefined') {
      localStorage.setItem(buildUiKey(heightStorageKey), panelHeight.toString());
    }
  }, [resizable, heightStorageKey, panelHeight]);

  // Handle resize
  const handleMouseDown = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = React.useCallback(
    (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const newHeight = e.clientY - containerRect.top;
      
      // Clamp to min/max
      const clampedHeight = Math.max(minHeight, Math.min(maxHeight, newHeight));
      setPanelHeight(clampedHeight);
    },
    [isResizing, minHeight, maxHeight]
  );

  const handleMouseUp = React.useCallback(() => {
    setIsResizing(false);
  }, []);

  // Add global mouse event listeners when resizing
  React.useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'row-resize';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  // Touch support for resize
  const handleTouchStart = React.useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleTouchMove = React.useCallback(
    (e: TouchEvent) => {
      if (!isResizing || !containerRef.current) return;

      const touch = e.touches[0];
      const containerRect = containerRef.current.getBoundingClientRect();
      const newHeight = touch.clientY - containerRect.top;
      
      const clampedHeight = Math.max(minHeight, Math.min(maxHeight, newHeight));
      setPanelHeight(clampedHeight);
    },
    [isResizing, minHeight, maxHeight]
  );

  const handleTouchEnd = React.useCallback(() => {
    setIsResizing(false);
  }, []);

  React.useEffect(() => {
    if (isResizing) {
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd);
    }

    return () => {
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isResizing, handleTouchMove, handleTouchEnd]);

  const resizeTo = (height: number) =>
    setPanelHeight(Math.max(minHeight, Math.min(maxHeight, height)));

  const handleResizeKeyDown = (e: React.KeyboardEvent) => {
    const heights: Record<string, number> = {
      ArrowUp: panelHeight - KEYBOARD_STEP,
      ArrowDown: panelHeight + KEYBOARD_STEP,
      Home: minHeight,
      End: maxHeight,
    };
    if (!(e.key in heights)) return;
    e.preventDefault();
    resizeTo(heights[e.key]);
  };

  // Not a tab stop: the resize handle itself takes the arrow keys
  const renderResizeButton = (
    label: string,
    Icon: typeof ChevronUp,
    step: number,
    limit: number
  ) => (
    <IconButton
      icon={Icon}
      label={label}
      size="sm"
      tabIndex={-1}
      onClick={() => resizeTo(panelHeight + step)}
      disabled={panelHeight === limit}
    />
  );
  const resizeButtons = resizable && (
    <div
      className={cn(
        'flex',
        !title && 'absolute right-4 bottom-2 z-10 rounded-md bg-surface'
      )}
    >
      {renderResizeButton(
        t('common.makeEditorShorter'),
        ChevronUp,
        -BUTTON_STEP,
        minHeight
      )}
      {renderResizeButton(
        t('common.makeEditorTaller'),
        ChevronDown,
        BUTTON_STEP,
        maxHeight
      )}
    </div>
  );

  // Create highlight extension when highlights change
  const highlightExtension = React.useMemo(() => {
    if (highlights.length === 0) {
      return [];
    }
    return [createHighlightExtension(highlights, isDark)];
  }, [highlights, isDark]); // Recreate when highlights or theme changes

  const attributes: Record<string, string> = {};
  if (label) attributes['aria-label'] = label;
  if (status === 'error') attributes['aria-invalid'] = 'true';
  if (readOnly) {
    // The keyboard can reach and scroll it
    attributes.tabindex = '0';
    attributes['aria-readonly'] = 'true';
  } else {
    attributes['aria-description'] = t('common.editorTabHint');
  }

  // Calculate editor height based on container - only when className includes h-full or specific height
  React.useEffect(() => {
    // Only use ResizeObserver if we need dynamic height calculation
    // For fixed heights (h-40, h-64, etc.), CodeMirror's height="100%" should work
    if (!className?.includes('h-full') && !className?.includes('flex-1')) {
      return;
    }

    const updateHeight = () => {
      if (editorContainerRef.current) {
        const containerHeight = editorContainerRef.current.offsetHeight;
        if (containerHeight > 0) {
          setEditorHeight(`${containerHeight}px`);
        }
      }
    };

    // Initial height calculation with a small delay to ensure DOM is ready
    const timeoutId = setTimeout(updateHeight, 0);
    
    // Use ResizeObserver to update height when container size changes
    const resizeObserver = new ResizeObserver(updateHeight);
    if (editorContainerRef.current) {
      resizeObserver.observe(editorContainerRef.current);
    }

    return () => {
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
    };
  }, [className]);

  // Build style for resizable
  const containerStyle: React.CSSProperties = resizable
    ? { height: `${panelHeight}px` }
    : {};

  // Before CodeMirror gets the file: it would insert the text at the pointer.
  // Dragged text is left to it.
  const forFiles =
    (handler: (event: React.DragEvent) => void) => (event: React.DragEvent) => {
      if (event.dataTransfer.types.includes('Files')) handler(event);
    };
  const dropHandlers = file && {
    onDragOverCapture: forFiles(onDragOver),
    onDragLeaveCapture: forFiles(onDragLeave),
    onDropCapture: forFiles(onDrop),
  };

  return (
    <div
      ref={containerRef}
      {...dropHandlers}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border bg-surface',
        status === 'error' ? 'border-danger-border' : 'border-line',
        resizable && 'relative',
        isDragging && 'outline-2 -outline-offset-2 outline-accent',
        // When resizable, don't use className heights
        !resizable && className
      )}
      style={containerStyle}
      data-mode={mode}
    >
      {title && (
        <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 border-b border-line bg-surface-muted px-3 text-sm text-foreground">
          <span id={titleId} className="font-semibold">
            {title}
          </span>
          {titleTooltip && (
            <HelpTip
              content={titleTooltip}
              labelId={titleId}
              position="bottom"
            />
          )}
          {status === 'error' && (
            <span className="inline-flex items-center gap-1 text-xs text-danger-text">
              <CircleAlert aria-hidden className="size-4" />
              {t('common.error')}
            </span>
          )}
          {(actions || file || resizeButtons) && (
            <div className="ml-auto flex flex-wrap items-center gap-1">
              {file && (
                <>
                  <Button
                    icon={Upload}
                    size="sm"
                    className="my-0.5 pointer-coarse:min-h-11"
                    title={limits}
                    isLoading={isLoading}
                    onClick={openDialog}
                  >
                    {t('common.chooseFile')}
                  </Button>
                  <input
                    ref={inputRef}
                    type="file"
                    accept={file.accept}
                    onChange={onChoose}
                    className="hidden"
                  />
                </>
              )}
              {actions}
              {resizeButtons}
            </div>
          )}
        </div>
      )}
      <div ref={editorContainerRef} className="flex-1 min-h-0 overflow-hidden">
        <CodeMirror
          key={`editor-${isDark ? 'dark' : 'light'}`}
          value={value}
          height={editorHeight}
          className={cn(
            'text-sm font-mono h-full',
            '[&_.cm-editor]:h-full!',
            '[&_.cm-scroller]:h-full! [&_.cm-scroller]:overflow-auto!',
            '[&_.cm-focused]:outline-2! [&_.cm-focused]:-outline-offset-2! [&_.cm-focused]:outline-focus!'
          )}
          onChange={(next) => onChange?.(next)}
          editable={!readOnly}
          placeholder={placeholder}
          extensions={[
            EditorView.lineWrapping,
            EditorView.contentAttributes.of(attributes),
            ...highlightExtension,
          ]}
          theme={isDark ? oneDark : undefined}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: false,
          }}
        />
      </div>
      
      {!title && resizeButtons}

      {/* Resize Handle */}
      {resizable && (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="horizontal"
          aria-label={t('common.resizeEditor')}
          aria-valuenow={Math.round(panelHeight)}
          aria-valuemin={minHeight}
          aria-valuemax={maxHeight}
          onKeyDown={handleResizeKeyDown}
          className={cn(
            'group absolute right-0 bottom-0 left-0 flex h-2 cursor-row-resize items-center justify-center select-none',
            'transition-colors duration-150 hover:bg-surface-selected',
            FOCUS_RING_INSET,
            isResizing && 'bg-surface-selected'
          )}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          title={t('common.dragToResize')}
        >
          <div
            className={cn(
              'h-1 w-16 rounded-full transition-colors duration-150 group-hover:bg-accent',
              isResizing ? 'bg-accent' : 'bg-control'
            )}
          />
        </div>
      )}
    </div>
  );
};
