import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { buttonClasses, PEER_FOCUS_RING } from '@/components/ui/controlStyles';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import type { FormDataItem } from '../types';
import { createFormDataItem } from './formDataItem';

/** Name or value: a line of its own unless the editor is wide enough */
const FIELD = 'col-span-2 [@container(min-width:24rem)]:col-span-1';

interface FormDataEditorProps {
  items: FormDataItem[];
  onChange: (items: FormDataItem[]) => void;
  disabled?: boolean;
}

/** Fields of a multipart body: text or a file */
export function FormDataEditor({
  items,
  onChange,
  disabled,
}: FormDataEditorProps) {
  const { t } = useI18n();
  const addRef = useRef<HTMLButtonElement>(null);
  /** The row the user has just added takes the focus */
  const [addedId, setAddedId] = useState<string | null>(null);

  const change = (id: string, part: Partial<FormDataItem>) =>
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...part } : item))
    );

  const add = (type: FormDataItem['type']) => {
    const item = createFormDataItem(type);
    setAddedId(item.id);
    onChange([...items, item]);
  };

  const remove = (id: string) => {
    // The button with the focus goes away
    flushSync(() => onChange(items.filter((item) => item.id !== id)));
    addRef.current?.focus();
  };

  return (
    <div className="space-y-2 [container-type:inline-size]">
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            // Narrow: type and delete button, then name and value on a line each
            'grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-x-2 gap-y-1',
            '[@container(min-width:24rem)]:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_2rem]'
          )}
        >
          <Select
            label={t('tool.apiTester.bodyType')}
            value={item.type}
            onChange={(type) => change(item.id, { type })}
            options={[
              { value: 'text', label: t('tool.apiTester.fieldText') },
              { value: 'file', label: t('tool.apiTester.fieldFile') },
            ]}
            disabled={disabled}
            className="w-24"
          />
          <Input
            size="sm"
            aria-label={t('common.keyValue.key')}
            placeholder={t('common.keyValue.key')}
            value={item.key}
            onChange={(event) => change(item.id, { key: event.target.value })}
            autoFocus={item.id === addedId}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            className={cn(FIELD, 'font-mono')}
          />
          {item.type === 'text' ? (
            <Input
              size="sm"
              aria-label={t('common.keyValue.value')}
              placeholder={t('common.keyValue.value')}
              value={item.textValue || ''}
              onChange={(event) =>
                change(item.id, { textValue: event.target.value })
              }
              autoComplete="off"
              spellCheck={false}
              disabled={disabled}
              className={cn(FIELD, 'font-mono')}
            />
          ) : (
            <FileField
              fileName={item.fileName}
              onChange={(file) => change(item.id, file)}
              disabled={disabled}
            />
          )}
          <IconButton
            icon={Trash2}
            size="sm"
            label={t('common.keyValue.remove')}
            onClick={() => remove(item.id)}
            disabled={disabled}
            className="col-start-2 row-start-1 [@container(min-width:24rem)]:col-start-4"
          />
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          ref={addRef}
          variant="ghost"
          size="sm"
          onClick={() => add('text')}
          disabled={disabled}
        >
          {t('tool.apiTester.addText')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => add('file')}
          disabled={disabled}
        >
          {t('tool.apiTester.addFile')}
        </Button>
      </div>
    </div>
  );
}

interface FileFieldProps {
  fileName?: string;
  onChange: (
    file: Pick<FormDataItem, 'fileName' | 'fileData' | 'mimeType'>
  ) => void;
  disabled?: boolean;
}

function FileField({ fileName, onChange, disabled }: FileFieldProps) {
  const { t } = useI18n();
  const id = useId();
  const [file, setFile] = useState<File | null>(null);

  // The other fields may have changed while the file was read
  const report = useEffectEvent((read: File, dataUrl: string) =>
    onChange({
      fileName: read.name,
      fileData: dataUrl.split(',')[1],
      mimeType: read.type,
    })
  );
  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => report(file, reader.result as string);
    reader.readAsDataURL(file);
    return () => {
      reader.onload = null;
    };
  }, [file]);

  return (
    <div className={cn(FIELD, 'relative flex flex-wrap items-center gap-2')}>
      <input
        type="file"
        id={id}
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        disabled={disabled}
        className="peer sr-only"
      />
      <label
        htmlFor={id}
        className={buttonClasses({ size: 'sm' }, PEER_FOCUS_RING)}
      >
        {t('tool.apiTester.chooseFile')}
      </label>
      <span className="max-w-full truncate text-sm text-muted">
        {fileName ?? t('tool.apiTester.noFile')}
      </span>
    </div>
  );
}
