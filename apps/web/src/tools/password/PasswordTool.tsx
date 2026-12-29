import { useState } from 'react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GenerateButton } from '@/components/common/GenerateButton';
import { GeneratedList } from '@/components/common/GeneratedList';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import type { Tone } from '@/components/ui/Badge';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { FOCUS_RING } from '@/components/ui/controlStyles';
import { NumberField } from '@/components/ui/NumberField';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { useToolSetup } from '@/hooks/useToolSetup';
import { cn } from '@/lib/utils';
import { createPasswords, type Strength } from './generate';
import {
  DEFAULT_STATE,
  MAX_COUNT,
  MAX_LENGTH,
  MIN_LENGTH,
  type PasswordToolState,
} from './state';

const STRENGTHS: Record<Strength, { text: string; tone: Tone }> = {
  weak: { text: 'tool.password.weak', tone: 'danger' },
  medium: { text: 'tool.password.medium', tone: 'warning' },
  strong: { text: 'tool.password.strong', tone: 'success' },
  'very-strong': { text: 'tool.password.veryStrong', tone: 'success' },
};

type Flag = {
  [Key in keyof PasswordToolState]: PasswordToolState[Key] extends boolean
    ? Key
    : never;
}[keyof PasswordToolState];

const CHARACTER_TYPES: { field: Flag; label: string }[] = [
  { field: 'includeUppercase', label: 'tool.password.uppercase' },
  { field: 'includeLowercase', label: 'tool.password.lowercase' },
  { field: 'includeNumbers', label: 'tool.password.numbers' },
  { field: 'includeSymbols', label: 'tool.password.symbols' },
];
const EXCLUSIONS: { field: Flag; label: string; help: string }[] = [
  {
    field: 'excludeSimilar',
    label: 'tool.password.excludeSimilar',
    help: 'tool.password.excludeSimilarTooltip',
  },
  {
    field: 'excludeAmbiguous',
    label: 'tool.password.excludeAmbiguous',
    help: 'tool.password.excludeAmbiguousTooltip',
  },
];

export function PasswordTool() {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup<PasswordToolState>('password', 'password', DEFAULT_STATE);

  // The passwords on the page always belong to the current options
  const [generated, setGenerated] = useState(() => ({
    state,
    ...createPasswords(state),
  }));
  const generate = () => setGenerated({ state, ...createPasswords(state) });
  if (generated.state !== state) generate();
  const { passwords, strength, error } = generated;

  let message: string | undefined;
  if (error === 'charType') message = t('tool.password.atLeastOneCharType');
  else if (error === 'length') message = t('tool.password.lengthError');
  else if (error) {
    message =
      error.failure instanceof Error
        ? error.failure.message
        : t('tool.password.failedToGenerate');
  }
  const badge = strength && {
    text: t(STRENGTHS[strength].text),
    tone: STRENGTHS[strength].tone,
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.password.title')}
        description={t('tool.password.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <Panel contentClassName="space-y-4 p-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <NumberField
                label={t('tool.password.length')}
                help={t('tool.password.lengthTooltip')}
                min={MIN_LENGTH}
                max={MAX_LENGTH}
                value={state.length}
                onChange={(length) => updateState({ length })}
                className="w-32 shrink-0"
              />
              <input
                type="range"
                aria-label={t('tool.password.length')}
                min={MIN_LENGTH}
                max={MAX_LENGTH}
                value={state.length}
                onChange={(event) =>
                  updateState({ length: Number(event.target.value) })
                }
                // In line with the field below its label
                className={cn(
                  'mt-7 h-9 min-w-0 flex-1 cursor-pointer rounded-md accent-accent pointer-coarse:h-11',
                  FOCUS_RING
                )}
              />
            </div>
            <NumberField
              label={t('tool.password.count')}
              help={t('tool.password.countTooltip')}
              min={1}
              max={MAX_COUNT}
              value={state.count}
              onChange={(count) => updateState({ count })}
              className="w-32"
            />
          </div>

          <div>
            <OptionLabel
              tooltip={t('tool.password.characterTypesTooltip')}
              className="font-medium"
            >
              {t('tool.password.characterTypes')}
            </OptionLabel>
            <div
              role="group"
              aria-label={t('tool.password.characterTypes')}
              className="flex flex-wrap gap-x-4 gap-y-1"
            >
              {CHARACTER_TYPES.map(({ field, label }) => (
                <CheckboxWithLabel
                  key={field}
                  label={t(label)}
                  checked={state[field]}
                  onChange={(checked) => updateState({ [field]: checked })}
                />
              ))}
            </div>
          </div>

          <div>
            <OptionLabel
              tooltip={t('tool.password.exclusionOptionsTooltip')}
              className="font-medium"
            >
              {t('tool.password.exclusionOptions')}
            </OptionLabel>
            <div
              role="group"
              aria-label={t('tool.password.exclusionOptions')}
              className="flex flex-wrap gap-x-4 gap-y-1"
            >
              {EXCLUSIONS.map(({ field, label, help }) => (
                <CheckboxWithLabel
                  key={field}
                  label={t(label)}
                  help={t(help)}
                  checked={state[field]}
                  onChange={(checked) => updateState({ [field]: checked })}
                />
              ))}
            </div>
          </div>

          <GenerateButton onClick={generate}>
            {t('tool.password.regenerate')}
          </GenerateButton>
        </Panel>

        {message ? (
          <ErrorBanner message={message} />
        ) : (
          <GeneratedList
            title={t('tool.password.generatedPasswords')}
            help={t('tool.password.strengthTooltip')}
            items={passwords.map((value) => ({ value, badge }))}
            copyMessage={t('tool.password.passwordCopied')}
            copyAllMessage={t('tool.password.allPasswordsCopied')}
          />
        )}
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
