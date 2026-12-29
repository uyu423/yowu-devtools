import { useState } from 'react';
import { GenerateButton } from '@/components/common/GenerateButton';
import { GeneratedList } from '@/components/common/GeneratedList';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Field } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { useToolSetup } from '@/hooks/useToolSetup';
import { createIds } from './generate';
import { DEFAULT_STATE, MAX_COUNT, type UuidToolState } from './state';

const DESCRIPTIONS: Record<UuidToolState['type'], string> = {
  'uuid-v4': 'tool.uuid.uuidV4Desc',
  'uuid-v7': 'tool.uuid.uuidV7Desc',
  ulid: 'tool.uuid.ulidDesc',
};

export function UuidTool() {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup<UuidToolState>('uuid', 'uuid', DEFAULT_STATE);

  // The ids on the page always belong to the current options
  const [generated, setGenerated] = useState(() => ({
    state,
    ids: createIds(state),
  }));
  const generate = () => setGenerated({ state, ids: createIds(state) });
  if (generated.state !== state) generate();

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.uuid.title')}
        description={t('tool.uuid.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <Panel contentClassName="space-y-4 p-3">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Field
              label={t('tool.uuid.type')}
              help={t('tool.uuid.typeTooltip')}
              // Stored data can name a type that no longer exists
              hint={t(DESCRIPTIONS[state.type] ?? DESCRIPTIONS['uuid-v4'])}
            >
              <Select
                size="md"
                value={state.type}
                onChange={(type) => updateState({ type })}
                options={[
                  { value: 'uuid-v4', label: t('tool.uuid.uuidV4') },
                  { value: 'uuid-v7', label: t('tool.uuid.uuidV7') },
                  { value: 'ulid', label: t('tool.uuid.ulid') },
                ]}
              />
            </Field>
            <NumberField
              label={t('tool.uuid.count')}
              help={t('tool.uuid.countTooltip')}
              hint={t('tool.uuid.countHint')}
              min={1}
              max={MAX_COUNT}
              value={state.count}
              onChange={(count) => updateState({ count })}
            />
            <div className="flex min-w-0 flex-col gap-1">
              <OptionLabel
                tooltip={t('tool.uuid.formatTooltip')}
                className="font-medium"
              >
                {t('tool.uuid.format')}
              </OptionLabel>
              <SegmentedControl
                label={t('tool.uuid.format')}
                options={[
                  { value: 'lowercase' as const, label: t('tool.uuid.lowercase') },
                  { value: 'uppercase' as const, label: t('tool.uuid.uppercase') },
                ]}
                value={state.format}
                onChange={(format) => updateState({ format })}
              />
            </div>
          </div>
          <GenerateButton onClick={generate}>
            {t('tool.uuid.regenerate')}
          </GenerateButton>
        </Panel>

        <GeneratedList
          title={t('tool.uuid.generatedIds')}
          items={generated.ids.map((value) => ({ value }))}
          copyMessage={t('tool.uuid.idCopied')}
          copyAllMessage={t('tool.uuid.allIdsCopied')}
        />
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
