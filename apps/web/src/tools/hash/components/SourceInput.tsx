import { useEffect, useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { EditorPanel } from '@/components/common/EditorPanel';
import { Panel } from '@/components/common/Panel';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useFileLoader } from '@/hooks/useFileLoader';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatDateTime, formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

const MAX_FILE_SIZE = 100 * 1024 * 1024;
/** The same for text and file, so that nothing below moves */
const HEIGHT = 'h-40';

interface FilePanelProps {
  file: File;
  onFileChange: (file: File | null) => void;
}

/** The chosen file. Another one can be dropped on it. */
function FilePanel({ file, onFileChange }: FilePanelProps) {
  const { t, locale } = useI18n();
  const {
    inputRef,
    isDragging,
    limits,
    openDialog,
    onChoose,
    onDragOver,
    onDragLeave,
    onDrop,
  } = useFileLoader({ onFile: onFileChange, maxSize: MAX_FILE_SIZE });

  const details = [
    [t('tool.hash.file'), file.name],
    [t('tool.hash.fileSize'), formatFileSize(file.size, locale)],
    [t('tool.hash.modified'), formatDateTime(file.lastModified, locale)],
  ];

  return (
    <div onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <Panel
        title={t('tool.hash.file')}
        actions={
          <>
            <Button
              icon={Upload}
              size="sm"
              className="my-0.5 pointer-coarse:min-h-11"
              title={limits}
              onClick={openDialog}
            >
              {t('common.changeFile')}
            </Button>
            <input
              ref={inputRef}
              type="file"
              onChange={onChoose}
              className="hidden"
            />
            <IconButton
              icon={X}
              label={t('tool.hash.removeFile')}
              size="sm"
              className="pointer-coarse:size-11"
              onClick={() => onFileChange(null)}
            />
          </>
        }
        className={cn(
          HEIGHT,
          'overflow-hidden',
          isDragging && 'outline-2 -outline-offset-2 outline-accent'
        )}
        contentClassName="overflow-y-auto p-3"
      >
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
          {details.map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-muted">{name}</dt>
              <dd className="break-all">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}

interface SourceInputProps {
  text: string;
  onTextChange: (text: string) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
}

/** Text, or a file that takes its place until the user removes it */
export function SourceInput({
  text,
  onTextChange,
  file,
  onFileChange,
}: SourceInputProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const hasFile = file !== null;
  const hadFile = useRef(hasFile);

  // The button with the focus is gone after the change: go on with the one for files
  useEffect(() => {
    if (hadFile.current === hasFile) return;
    hadFile.current = hasFile;
    if (document.activeElement === document.body) {
      containerRef.current?.querySelector('button')?.focus();
    }
  }, [hasFile]);

  return (
    <div ref={containerRef}>
      {file ? (
        <FilePanel file={file} onFileChange={onFileChange} />
      ) : (
        <EditorPanel
          title={t('tool.hash.text')}
          value={text}
          onChange={onTextChange}
          placeholder={t('tool.hash.enterTextPlaceholder')}
          file={{ onFile: onFileChange, maxSize: MAX_FILE_SIZE }}
          className={HEIGHT}
        />
      )}
    </div>
  );
}
