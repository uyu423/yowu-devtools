import { useId, useState, type DragEvent, type ReactNode, type Ref } from 'react';
import { Upload } from 'lucide-react';
import { Panel } from '@/components/common/Panel';
import { buttonClasses, PEER_FOCUS_RING } from '@/components/ui/controlStyles';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';

interface MediaPanelProps {
  /** For the file dialog. A dropped file can have any type. */
  accept: string;
  /** What to do as long as no file is open */
  dropText: string;
  /** Accepted formats and other ways to open a file */
  hints: string[];
  /** Shown while a file is dragged over the open one */
  replaceText: string;
  /** The open file */
  file: { name: string; details: string } | null;
  onFile: (file: File) => void;
  /** Its `click()` opens the file dialog */
  inputRef?: Ref<HTMLInputElement>;
  /** Preview of the open file */
  children: ReactNode;
}

/** Drop area of a studio, and the preview after a file was opened */
export function MediaPanel({
  accept,
  dropText,
  hints,
  replaceText,
  file,
  onFile,
  inputRef,
  children,
}: MediaPanelProps) {
  const { t } = useI18n();
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);

  const handleDragLeave = (event: DragEvent) => {
    // Also sent when the pointer moves onto a child
    const target = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(target)) setIsDragging(false);
  };
  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) onFile(dropped);
  };

  return (
    <div
      className="relative"
      onDragOver={(event) => {
        // Otherwise the browser opens the file
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <Panel title={t('common.studio.preview')} contentClassName="relative p-3">
        {/* One input for both states, so that it keeps the focus */}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          className="peer sr-only"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            // The same file can be chosen again
            event.target.value = '';
            if (chosen) onFile(chosen);
          }}
        />
        {file ? (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 peer-focus-visible:[&_label]:outline-2 peer-focus-visible:[&_label]:outline-offset-2 peer-focus-visible:[&_label]:outline-focus">
              <p className="min-w-0 flex-1 basis-40 break-all">
                {file.name}{' '}
                <span className="block text-xs text-muted">{file.details}</span>
              </p>
              <label htmlFor={inputId} className={buttonClasses({ size: 'sm' })}>
                <Upload aria-hidden className="size-4 shrink-0" />
                {t('common.changeFile')}
              </label>
            </div>
            {children}
          </>
        ) : (
          <label
            htmlFor={inputId}
            className={cn(
              'flex h-[max(16rem,45dvh)] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-4 text-center',
              PEER_FOCUS_RING,
              isDragging
                ? 'border-accent bg-surface-selected'
                : 'border-control hover:bg-surface-hover'
            )}
          >
            <Upload aria-hidden className="size-6 text-muted" />
            <span className="font-medium">{dropText}</span>
            {hints.map((hint) => (
              <span key={hint} className="text-xs text-muted">
                {hint}
              </span>
            ))}
          </label>
        )}
      </Panel>
      {file && isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-accent bg-surface-selected p-4 text-center text-sm font-medium text-link">
          {replaceText}
        </div>
      )}
    </div>
  );
}
