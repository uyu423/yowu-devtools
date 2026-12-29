import type { Ref } from 'react';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useI18n } from '@/hooks/useI18nHooks';
import type { BurstBody, BurstBodyMode } from '../types';

const MODES: readonly BurstBodyMode[] = ['raw', 'json', 'form'];

const EXAMPLES: Partial<Record<BurstBodyMode, string>> = {
  json: '{"key": "value"}',
  form: 'key1=value1&key2=value2',
};

interface BodyEditorProps {
  body: BurstBody;
  onChange: (body: BurstBody) => void;
  error?: string;
  textRef?: Ref<HTMLTextAreaElement>;
  disabled?: boolean;
}

export function BodyEditor({
  body,
  onChange,
  error,
  textRef,
  disabled,
}: BodyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <SegmentedControl
        size="sm"
        label={t('common.mode')}
        options={MODES.map((mode) => ({
          value: mode,
          label: t(`tool.apiBurstTest.body.${mode}`),
        }))}
        value={body.mode}
        onChange={(mode) => onChange({ ...body, mode })}
        disabled={disabled}
      />
      <Field
        label={t('tool.apiBurstTest.body.label')}
        hint={t(`tool.apiBurstTest.body.${body.mode}Hint`)}
        error={error}
      >
        <Textarea
          ref={textRef}
          value={body.text}
          onChange={(event) => onChange({ ...body, text: event.target.value })}
          placeholder={
            EXAMPLES[body.mode] ?? t('tool.apiBurstTest.body.placeholder')
          }
          disabled={disabled}
          rows={6}
          spellCheck={false}
          className="max-h-80 min-h-24 resize-y font-mono"
        />
      </Field>
    </div>
  );
}
