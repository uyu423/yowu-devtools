/**
 * BodyEditor - Request body editor with multiple types
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle, Check } from 'lucide-react';
import type { RequestBody, BodyKind, KeyValueItem, FormDataItem } from '../types';
import { validateJson, formatJson, minifyJson, createKeyValueItem, generateId } from '../utils';
import { KeyValueEditor } from './KeyValueEditor';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { useI18n } from '@/hooks/useI18nHooks';
import { useResolvedTheme } from '@/hooks/useThemeHooks';

interface BodyEditorProps {
  body: RequestBody;
  onChange: (body: RequestBody) => void;
  disabled?: boolean;
}

const BODY_TYPES: { kind: BodyKind; labelKey: string }[] = [
  { kind: 'none', labelKey: 'bodyNone' },
  { kind: 'text', labelKey: 'bodyRaw' },
  { kind: 'json', labelKey: 'bodyJson' },
  { kind: 'urlencoded', labelKey: 'bodyUrlencoded' },
  { kind: 'multipart', labelKey: 'bodyFormData' },
];

export const BodyEditor: React.FC<BodyEditorProps> = ({ body, onChange, disabled }) => {
  const { t } = useI18n();
  const resolvedTheme = useResolvedTheme();
  const isDark = resolvedTheme === 'dark';

  const handleKindChange = (kind: BodyKind) => {
    switch (kind) {
      case 'none':
        onChange({ kind: 'none' });
        break;
      case 'text':
        onChange({ kind: 'text', text: body.kind === 'json' ? body.text : '' });
        break;
      case 'json':
        onChange({ kind: 'json', text: body.kind === 'text' ? body.text : '{\n  \n}' });
        break;
      case 'urlencoded':
        onChange({
          kind: 'urlencoded',
          items: body.kind === 'urlencoded' ? body.items : [createKeyValueItem()],
        });
        break;
      case 'multipart':
        onChange({
          kind: 'multipart',
          items:
            body.kind === 'multipart'
              ? body.items
              : [{ id: generateId(), key: '', type: 'text' as const, textValue: '' }],
        });
        break;
    }
  };

  const handleTextChange = (text: string) => {
    if (body.kind === 'text' || body.kind === 'json') {
      onChange({ ...body, text });
    }
  };

  const handleItemsChange = (items: KeyValueItem[]) => {
    if (body.kind === 'urlencoded') {
      onChange({ ...body, items });
    }
  };

  const handleFormDataChange = (items: FormDataItem[]) => {
    if (body.kind === 'multipart') {
      onChange({ ...body, items });
    }
  };

  // JSON validation
  const jsonValidation = body.kind === 'json' ? validateJson(body.text) : { valid: true };

  return (
    <div className="space-y-3">
      {/* Type selector */}
      <div className="flex flex-wrap items-center gap-2">
        {BODY_TYPES.map((type) => (
          <button
            key={type.kind}
            onClick={() => handleKindChange(type.kind)}
            disabled={disabled}
            className={cn(
              'px-3 py-1.5 text-sm rounded-md transition-colors',
              body.kind === type.kind
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {t(`tool.apiTester.${type.labelKey}`)}
          </button>
        ))}
      </div>

      {/* Body content */}
      {body.kind === 'none' && (
        <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
          {t('tool.apiTester.noBody')}
        </div>
      )}

      {(body.kind === 'text' || body.kind === 'json') && (
        <div className="space-y-2">
          {/* JSON tools */}
          {body.kind === 'json' && (
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <div className="flex items-center gap-2 text-sm min-w-0 [overflow-wrap:anywhere]">
                {jsonValidation.valid ? (
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <Check className="w-4 h-4" />
                    {t('tool.apiTester.validJson')}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {jsonValidation.error}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTextChange(formatJson(body.text, 2))}
                  disabled={disabled || !jsonValidation.valid}
                  className="text-xs px-2 py-1 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-50"
                >
                  {t('tool.apiTester.formatJson')}
                </button>
                <button
                  onClick={() => handleTextChange(minifyJson(body.text))}
                  disabled={disabled || !jsonValidation.valid}
                  className="text-xs px-2 py-1 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-50"
                >
                  {t('tool.apiTester.minifyJson')}
                </button>
              </div>
            </div>
          )}

          {/* Editor */}
          <div className="border rounded-lg overflow-hidden border-gray-200 dark:border-gray-700">
            <CodeMirror
              value={body.text}
              onChange={handleTextChange}
              height="200px"
              extensions={[]}
              theme={isDark ? oneDark : undefined}
              editable={!disabled}
              basicSetup={{
                lineNumbers: true,
                foldGutter: body.kind === 'json',
                highlightActiveLine: true,
              }}
            />
          </div>
        </div>
      )}

      {body.kind === 'urlencoded' && (
        <KeyValueEditor
          items={body.items}
          onChange={handleItemsChange}
          disabled={disabled}
        />
      )}

      {body.kind === 'multipart' && (
        <FormDataEditor items={body.items} onChange={handleFormDataChange} disabled={disabled} />
      )}
    </div>
  );
};

/** Name or value of a form field: a line of its own unless the editor is wide enough */
const FORM_FIELD = 'col-span-2 [@container(min-width:24rem)]:col-span-1';

/**
 * FormDataEditor - Editor for multipart form data with file support
 */
interface FormDataEditorProps {
  items: FormDataItem[];
  onChange: (items: FormDataItem[]) => void;
  disabled?: boolean;
}

const FormDataEditor: React.FC<FormDataEditorProps> = ({ items, onChange, disabled }) => {
  const { t } = useI18n();

  const handleAddItem = (type: 'text' | 'file') => {
    const newItem: FormDataItem = {
      id: generateId(),
      key: '',
      type,
      textValue: type === 'text' ? '' : undefined,
    };
    onChange([...items, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  const handleUpdateItem = (id: string, updates: Partial<FormDataItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  };

  const handleFileSelect = async (id: string, file: File) => {
    // Read file as base64
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      handleUpdateItem(id, {
        fileName: file.name,
        fileData: base64,
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2 [container-type:inline-size]">
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            // Narrow: type and delete button, then name and value on a line each
            'grid items-center gap-x-2 gap-y-1 grid-cols-[minmax(0,1fr)_1.75rem]',
            '[@container(min-width:24rem)]:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_1.75rem]'
          )}
        >
          {/* Type selector */}
          <select
            value={item.type}
            onChange={(e) => handleUpdateItem(item.id, { type: e.target.value as 'text' | 'file' })}
            disabled={disabled}
            className={cn(
              'justify-self-start h-8 px-2 text-sm rounded-sm border',
              'border-gray-200 dark:border-gray-700',
              'bg-white dark:bg-gray-900',
              'text-gray-900 dark:text-gray-100'
            )}
          >
            <option value="text">{t('tool.apiTester.fieldText')}</option>
            <option value="file">{t('tool.apiTester.fieldFile')}</option>
          </select>

          {/* Key input */}
          <input
            type="text"
            value={item.key}
            onChange={(e) => handleUpdateItem(item.id, { key: e.target.value })}
            placeholder={t('tool.apiTester.key')}
            disabled={disabled}
            className={cn(
              FORM_FIELD,
              'w-full h-8 px-2 py-1 text-sm rounded-sm border',
              'border-gray-200 dark:border-gray-700',
              'bg-white dark:bg-gray-900',
              'text-gray-900 dark:text-gray-100'
            )}
          />

          {/* Value input */}
          {item.type === 'text' ? (
            <input
              type="text"
              value={item.textValue || ''}
              onChange={(e) => handleUpdateItem(item.id, { textValue: e.target.value })}
              placeholder={t('tool.apiTester.value')}
              disabled={disabled}
              className={cn(
                FORM_FIELD,
                'w-full h-8 px-2 py-1 text-sm rounded-sm border',
                'border-gray-200 dark:border-gray-700',
                'bg-white dark:bg-gray-900',
                'text-gray-900 dark:text-gray-100'
              )}
            />
          ) : (
            <div className={cn(FORM_FIELD, 'flex flex-wrap items-center gap-2')}>
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect(item.id, file);
                }}
                disabled={disabled}
                className="hidden"
                id={`file-${item.id}`}
              />
              <label
                htmlFor={`file-${item.id}`}
                className={cn(
                  'px-3 py-1.5 text-sm rounded-sm border cursor-pointer',
                  'border-gray-200 dark:border-gray-700',
                  'bg-gray-50 dark:bg-gray-800',
                  'text-gray-700 dark:text-gray-300',
                  'hover:bg-gray-100 dark:hover:bg-gray-700'
                )}
              >
                {t('tool.apiTester.chooseFile')}
              </label>
              {item.fileName && (
                <span className="max-w-full text-sm text-gray-500 dark:text-gray-400 truncate">
                  {item.fileName}
                </span>
              )}
            </div>
          )}

          {/* Delete button */}
          <button
            onClick={() => handleRemoveItem(item.id)}
            disabled={disabled}
            className="row-start-1 col-start-2 [@container(min-width:24rem)]:col-start-4 p-1.5 rounded-sm text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <span className="sr-only">{t('tool.apiTester.remove')}</span>×
          </button>
        </div>
      ))}

      {/* Add buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => handleAddItem('text')}
          disabled={disabled}
          className="text-sm text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
        >
          {t('tool.apiTester.addText')}
        </button>
        <button
          onClick={() => handleAddItem('file')}
          disabled={disabled}
          className="text-sm text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
        >
          {t('tool.apiTester.addFile')}
        </button>
      </div>
    </div>
  );
};

export default BodyEditor;

