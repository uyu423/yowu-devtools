import { Check, CircleAlert } from 'lucide-react';
import { EditorPanel } from '@/components/common/EditorPanel';
import { KeyValueEditor } from '@/components/common/KeyValueEditor';
import { Button } from '@/components/ui/Button';
import { Select, type SelectOption } from '@/components/ui/Select';
import { useI18n } from '@/hooks/useI18nHooks';
import { createKeyValueItem } from '@/lib/http/editableRequest';
import type { RequestBody } from '../types';
import { formatJson, minifyJson, validateJson } from '../utils';
import { FormDataEditor } from './FormDataEditor';
import { createFormDataItem } from './formDataItem';

type BodyKind = RequestBody['kind'];

/** Body of the chosen type. Text stays when only its format changes. */
const convertBody = (body: RequestBody, kind: BodyKind): RequestBody => {
  if (body.kind === kind) return body;
  switch (kind) {
    case 'none':
      return { kind };
    case 'text':
      return { kind, text: body.kind === 'json' ? body.text : '' };
    case 'json':
      return { kind, text: body.kind === 'text' ? body.text : '{\n  \n}' };
    case 'urlencoded':
      return { kind, items: [createKeyValueItem()] };
    case 'multipart':
      return { kind, items: [createFormDataItem('text')] };
  }
};

interface BodyEditorProps {
  body: RequestBody;
  onChange: (body: RequestBody) => void;
  disabled?: boolean;
}

export function BodyEditor({ body, onChange, disabled }: BodyEditorProps) {
  const { t } = useI18n();
  const kinds: SelectOption<BodyKind>[] = [
    { value: 'none', label: t('tool.apiTester.bodyNone') },
    { value: 'text', label: t('tool.apiTester.bodyRaw') },
    { value: 'json', label: t('tool.apiTester.bodyJson') },
    { value: 'urlencoded', label: t('tool.apiTester.bodyUrlencoded') },
    { value: 'multipart', label: t('tool.apiTester.bodyFormData') },
  ];

  return (
    <div className="space-y-3">
      <Select
        label={t('tool.apiTester.bodyType')}
        options={kinds}
        value={body.kind}
        onChange={(kind) => onChange(convertBody(body, kind))}
        disabled={disabled}
        className="w-56"
      />

      {body.kind === 'none' && (
        <p className="text-sm text-muted">{t('tool.apiTester.noBody')}</p>
      )}

      {body.kind === 'text' && (
        <EditorPanel
          label={t('tool.apiTester.requestBody')}
          value={body.text}
          onChange={(text) => onChange({ ...body, text })}
          readOnly={disabled}
          className="h-52"
        />
      )}

      {body.kind === 'json' && (
        <JsonBody
          text={body.text}
          onChange={(text) => onChange({ ...body, text })}
          disabled={disabled}
        />
      )}

      {body.kind === 'urlencoded' && (
        <KeyValueEditor
          items={body.items}
          onChange={(items) => onChange({ ...body, items })}
          createItem={createKeyValueItem}
          disabled={disabled}
        />
      )}

      {body.kind === 'multipart' && (
        <FormDataEditor
          items={body.items}
          onChange={(items) => onChange({ ...body, items })}
          disabled={disabled}
        />
      )}
    </div>
  );
}

interface JsonBodyProps {
  text: string;
  onChange: (text: string) => void;
  disabled?: boolean;
}

function JsonBody({ text, onChange, disabled }: JsonBodyProps) {
  const { t } = useI18n();
  const { valid, error } = validateJson(text);
  return (
    <div className="space-y-1">
      <EditorPanel
        title={t('tool.apiTester.bodyJson')}
        label={t('tool.apiTester.requestBody')}
        mode="json"
        value={text}
        onChange={onChange}
        readOnly={disabled}
        className="h-60"
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange(formatJson(text, 2))}
              disabled={disabled || !valid}
            >
              {t('tool.apiTester.formatJson')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange(minifyJson(text))}
              disabled={disabled || !valid}
            >
              {t('tool.apiTester.minifyJson')}
            </Button>
          </>
        }
      />
      {valid ? (
        <p className="flex items-center gap-1 text-xs text-success-text">
          <Check aria-hidden className="size-4 shrink-0" />
          {t('tool.apiTester.validJson')}
        </p>
      ) : (
        <p className="flex items-start gap-1 text-xs [overflow-wrap:anywhere] text-danger-text">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
