import { useState, type ReactNode, type Ref } from 'react';
import { BookMarked, Play } from 'lucide-react';
import { EditorPanel } from '@/components/common/EditorPanel';
import { KeyValueEditor } from '@/components/common/KeyValueEditor';
import { RequestBar } from '@/components/common/RequestBar';
import { RunButton } from '@/components/common/RunButton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Disclosure } from '@/components/ui/Disclosure';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import {
  canHaveBody,
  COMMON_CONTENT_TYPES,
  COMMON_HEADERS,
} from '@/lib/http/editableRequest';
import { useDomainPresets } from '../hooks/useDomainPresets';
import { createPair, isFilledIn } from '../state';
import type { ApiDiffState, HttpMethod } from '../types';
import { moveQueryToParams } from '../utils/url';
import { DomainPresetModal } from './DomainPresetModal';

const METHODS: readonly HttpMethod[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
];

interface RequestFormProps {
  state: ApiDiffState;
  onChange: (part: Partial<ApiDiffState>) => void;
  /** The user has tried to run without everything that is needed */
  showsMissing: boolean;
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
  domainARef: Ref<HTMLInputElement>;
  domainBRef: Ref<HTMLInputElement>;
  pathRef: Ref<HTMLInputElement>;
  /** Options that depend on the extension */
  children: ReactNode;
}

/** Both domains and the request that is sent to them */
export function RequestForm({
  state,
  onChange,
  showsMissing,
  isRunning,
  onRun,
  onStop,
  domainARef,
  domainBRef,
  pathRef,
  children,
}: RequestFormProps) {
  const { t } = useI18n();
  const {
    presets,
    addPreset,
    removePreset,
    clearAllPresets,
    exportPresets,
    importPresets,
  } = useDomainPresets();
  const [presetSide, setPresetSide] = useState<'A' | 'B' | null>(null);

  const getError = (value: string, key: string) =>
    showsMissing && !value.trim()
      ? t(`tool.apiDiff.validation.${key}`)
      : undefined;

  const renderDomain = (side: 'A' | 'B', ref: Ref<HTMLInputElement>) => {
    const label = t(`tool.apiDiff.domain${side}`);
    const field = `domain${side}` as const;
    return (
      <div className="flex min-w-0 items-start gap-2">
        <Field
          label={label}
          error={getError(state[field], 'domainsRequired')}
          className="flex-1"
        >
          <Input
            ref={ref}
            value={state[field]}
            onChange={(event) => onChange({ [field]: event.target.value })}
            onKeyDown={(event) => {
              // With Ctrl or ⌘ the shortcut of the tool runs it
              if (event.key !== 'Enter' || event.ctrlKey || event.metaKey) return;
              if (!event.nativeEvent.isComposing && !isRunning) onRun();
            }}
            placeholder={`https://api-${side.toLowerCase()}.example.com`}
            isCode
            trimsPaste
            inputMode="url"
            className="font-mono"
          />
        </Field>
        {/* Below the height of the label, in one line with the field */}
        <Button
          icon={BookMarked}
          aria-label={`${t('tool.apiDiff.preset.open')}: ${label}`}
          onClick={() => setPresetSide(side)}
          className="mt-6 shrink-0"
        >
          {t('tool.apiDiff.preset.open')}
        </Button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {renderDomain('A', domainARef)}
        {renderDomain('B', domainBRef)}
      </div>

      <RequestBar
        methods={METHODS}
        method={state.method}
        onMethodChange={(method) => onChange({ method })}
        label={t('tool.apiDiff.path')}
        inputRef={pathRef}
        value={state.path}
        onChange={(path) => onChange({ path })}
        onCommit={() => {
          const { path, params } = moveQueryToParams(state);
          if (path !== state.path) onChange({ path, params });
        }}
        onSubmit={() => {
          if (!isRunning) onRun();
        }}
        placeholder="/api/v1/example"
        error={getError(state.path, 'pathRequired')}
        action={
          <RunButton
            label={t('tool.apiDiff.execute')}
            icon={Play}
            isRunning={isRunning}
            onRun={onRun}
            onStop={onStop}
          />
        }
      />

      {children}

      <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
        <Disclosure
          title={t('tool.apiDiff.parameters')}
          headingLevel={2}
          summary={<Badge>{state.params.filter(isFilledIn).length}</Badge>}
          defaultOpen
        >
          <KeyValueEditor
            items={state.params}
            onChange={(params) => onChange({ params })}
            createItem={createPair}
            keyLabel={t('common.keyValue.parameter')}
            keepsOneRow
          />
        </Disclosure>
        <Disclosure
          title={t('tool.apiDiff.headers')}
          headingLevel={2}
          summary={<Badge>{state.headers.filter(isFilledIn).length}</Badge>}
          defaultOpen
        >
          <KeyValueEditor
            items={state.headers}
            onChange={(headers) => onChange({ headers })}
            createItem={createPair}
            keyLabel={t('common.keyValue.header')}
            keySuggestions={COMMON_HEADERS}
            valueSuggestions={COMMON_CONTENT_TYPES}
            keepsOneRow
          />
        </Disclosure>
      </div>

      {canHaveBody(state.method) && (
        <EditorPanel
          title={t('tool.apiDiff.body')}
          mode="json"
          value={state.body}
          onChange={(body) => onChange({ body })}
          placeholder='{"key": "value"}'
          className="h-48"
        />
      )}

      {presetSide && (
        <DomainPresetModal
          isOpen
          onClose={() => setPresetSide(null)}
          targetSide={presetSide}
          presets={presets}
          onSelect={(domain) => onChange({ [`domain${presetSide}`]: domain })}
          onAddPreset={addPreset}
          onRemovePreset={removePreset}
          onClearAll={clearAllPresets}
          onExport={exportPresets}
          onImport={importPresets}
        />
      )}
    </div>
  );
}
