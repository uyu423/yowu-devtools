/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { CopyButton } from '@/components/ui/CopyButton';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useI18n } from '@/hooks/useI18nHooks';
import { cn } from '@/lib/utils';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';

interface PasswordToolState {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
  excludeSimilar: boolean;
  excludeAmbiguous: boolean;
  count: number;
}

const DEFAULT_STATE: PasswordToolState = {
  length: 16,
  includeUppercase: true,
  includeLowercase: true,
  includeNumbers: true,
  includeSymbols: true,
  excludeSimilar: false,
  excludeAmbiguous: false,
  count: 1,
};

// Character sets
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`';

// Ambiguous symbols to exclude
const AMBIGUOUS_SYMBOLS = '{}[]()/\\\'"`~,;:.<>';

// Calculate password strength based on entropy
type StrengthLevel = 'weak' | 'medium' | 'strong' | 'very-strong';

function calculateStrength(password: string, charsetSize: number): StrengthLevel {
  const entropy = Math.log2(Math.pow(charsetSize, password.length));
  
  if (entropy < 28) return 'weak';
  if (entropy < 40) return 'medium';
  if (entropy < 60) return 'strong';
  return 'very-strong';
}

function getStrengthColor(strength: StrengthLevel): string {
  switch (strength) {
    case 'weak':
      return 'bg-red-500';
    case 'medium':
      return 'bg-yellow-500';
    case 'strong':
      return 'bg-green-500';
    case 'very-strong':
      return 'bg-emerald-600';
  }
}

// Characters the options allow
function buildCharset(state: PasswordToolState): string {
  let charset = '';
  
  if (state.includeUppercase) {
    let uppercase = UPPERCASE;
    if (state.excludeSimilar) {
      uppercase = uppercase.replace(/[ILO]/g, '');
    }
    charset += uppercase;
  }
  
  if (state.includeLowercase) {
    let lowercase = LOWERCASE;
    if (state.excludeSimilar) {
      lowercase = lowercase.replace(/[ilo]/g, '');
    }
    charset += lowercase;
  }
  
  if (state.includeNumbers) {
    let numbers = NUMBERS;
    if (state.excludeSimilar) {
      numbers = numbers.replace(/[01]/g, '');
    }
    charset += numbers;
  }
  
  if (state.includeSymbols) {
    let symbols = SYMBOLS;
    if (state.excludeAmbiguous) {
      // Remove ambiguous symbols
      for (const char of AMBIGUOUS_SYMBOLS) {
        symbols = symbols.replace(char, '');
      }
    }
    charset += symbols;
  }

  return charset;
}

// Generate password based on options
function generatePassword(state: PasswordToolState): string {
  const charset = buildCharset(state);

  // Validate that at least one character type is selected
  if (charset.length === 0) {
    throw new Error('At least one character type must be selected');
  }
  
  // The 256 values of a byte cannot be shared out evenly among the characters.
  // Bytes above the last full multiple are replaced by new ones: with a plain
  // remainder they would favour the first characters.
  const limit = 256 - (256 % charset.length);
  const randomBytes = new Uint8Array(state.length);

  let password = '';
  while (password.length < state.length) {
    crypto.getRandomValues(randomBytes);
    for (const byte of randomBytes) {
      if (byte < limit && password.length < state.length) {
        password += charset[byte % charset.length];
      }
    }
  }

  return password;
}

/** As many passwords as the options ask for, or the reason why there are none */
function createPasswords(
  state: PasswordToolState,
  t: (key: string) => string
): { passwords: string[]; error: string | null } {
  // Validate at least one character type is selected
  if (!state.includeUppercase && !state.includeLowercase && !state.includeNumbers && !state.includeSymbols) {
    return { passwords: [], error: t('tool.password.atLeastOneCharType') };
  }

  // Validate length
  if (state.length < 4 || state.length > 128) {
    return { passwords: [], error: t('tool.password.lengthError') };
  }

  try {
    const passwords: string[] = [];
    for (let i = 0; i < state.count; i++) {
      passwords.push(generatePassword(state));
    }
    return { passwords, error: null };
  } catch (err) {
    return {
      passwords: [],
      error: err instanceof Error ? err.message : t('tool.password.failedToGenerate'),
    };
  }
}

const PasswordTool: React.FC = () => {
  const { t } = useI18n();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } = useToolState<PasswordToolState>(
    'password',
    DEFAULT_STATE,
    {
      shareStateFilter: ({ length, includeUppercase, includeLowercase, includeNumbers, includeSymbols, excludeSimilar, excludeAmbiguous, count }) => ({
        length,
        includeUppercase,
        includeLowercase,
        includeNumbers,
        includeSymbols,
        excludeSimilar,
        excludeAmbiguous,
        count,
      }),
    }
  );

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.password.title'),
  });

  const [generated, setGenerated] = React.useState(() => ({
    state,
    t,
    ...createPasswords(state, t),
  }));
  const { passwords, error } = generated;

  const generatePasswords = () =>
    setGenerated({ state, t, ...createPasswords(state, t) });

  // The passwords on the page always belong to the current options
  if (generated.state !== state || generated.t !== t) {
    generatePasswords();
  }

  const charsetSize = buildCharset(state).length;
  const strength = passwords.length > 0 && passwords[0] ? calculateStrength(passwords[0], charsetSize) : null;

  const getStrengthLabel = (s: StrengthLevel): string => {
    switch (s) {
      case 'weak':
        return t('tool.password.weak');
      case 'medium':
        return t('tool.password.medium');
      case 'strong':
        return t('tool.password.strong');
      case 'very-strong':
        return t('tool.password.veryStrong');
    }
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.password.title')}
        description={t('tool.password.description')}
        onReset={resetState}
        onShare={handleShare}
      />

      {/* Options */}
      <div className="mb-4 space-y-4">
        {/* Length */}
        <div>
          <OptionLabel tooltip={t('tool.password.lengthTooltip')}>
            <span className="text-sm font-medium">
              {t('tool.password.length')}: {state.length}
            </span>
          </OptionLabel>
          <div className="flex items-center gap-4">
            <input
              type="range"
              aria-label={t('tool.password.length')}
              min={4}
              max={128}
              value={state.length}
              onChange={(e) => {
                const length = parseInt(e.target.value, 10);
                updateState({ length });
              }}
              className="min-w-0 flex-1"
            />
            <Input
              type="number"
              size="sm"
              aria-label={t('tool.password.length')}
              min={4}
              max={128}
              value={state.length}
              onChange={(e) => {
                const length = Math.max(4, Math.min(128, parseInt(e.target.value, 10) || 4));
                updateState({ length });
              }}
              className="w-20"
            />
          </div>
        </div>

        {/* Character Types */}
        <div>
          <OptionLabel tooltip={t('tool.password.characterTypesTooltip')}>
            <span className="text-sm font-medium">
              {t('tool.password.characterTypes')}
            </span>
          </OptionLabel>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <CheckboxWithLabel
              label={t('tool.password.uppercase')}
              checked={state.includeUppercase}
              onChange={(includeUppercase) => updateState({ includeUppercase })}
            />
            <CheckboxWithLabel
              label={t('tool.password.lowercase')}
              checked={state.includeLowercase}
              onChange={(includeLowercase) => updateState({ includeLowercase })}
            />
            <CheckboxWithLabel
              label={t('tool.password.numbers')}
              checked={state.includeNumbers}
              onChange={(includeNumbers) => updateState({ includeNumbers })}
            />
            <CheckboxWithLabel
              label={t('tool.password.symbols')}
              checked={state.includeSymbols}
              onChange={(includeSymbols) => updateState({ includeSymbols })}
            />
          </div>
        </div>

        {/* Exclusion Options */}
        <div>
          <OptionLabel tooltip={t('tool.password.exclusionOptionsTooltip')}>
            <span className="text-sm font-medium">
              {t('tool.password.exclusionOptions')}
            </span>
          </OptionLabel>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <CheckboxWithLabel
              label={t('tool.password.excludeSimilar')}
              help={t('tool.password.excludeSimilarTooltip')}
              checked={state.excludeSimilar}
              onChange={(excludeSimilar) => updateState({ excludeSimilar })}
            />
            <CheckboxWithLabel
              label={t('tool.password.excludeAmbiguous')}
              help={t('tool.password.excludeAmbiguousTooltip')}
              checked={state.excludeAmbiguous}
              onChange={(excludeAmbiguous) => updateState({ excludeAmbiguous })}
            />
          </div>
        </div>

        {/* Count */}
        <div className="flex flex-wrap items-start gap-4">
          <Field
            label={t('tool.password.count')}
            help={t('tool.password.countTooltip')}
          >
            <Input
              type="number"
              min={1}
              max={20}
              value={state.count}
              onChange={(e) => {
                const count = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1));
                updateState({ count });
              }}
              className="w-24"
            />
          </Field>

          {/* In line with the field below its label */}
          <Button
            variant="primary"
            onClick={generatePasswords}
            className="mt-7"
          >
            {t('tool.password.regenerate')}
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <ErrorBanner message={error} className="mb-4" />
      )}

      {/* Output */}
      <div className="mb-4 flex-1 min-h-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('tool.password.generatedPasswords')} ({passwords.length})
            </label>
            {strength && state.count === 1 && (
              <div className="flex items-center gap-2">
                <OptionLabel
                  tooltip={t('tool.password.strengthTooltip')}
                  className="text-xs text-muted"
                >
                  {t('tool.password.strength')}
                </OptionLabel>
                <div className="flex items-center gap-2">
                  <div className={cn('w-2 h-2 rounded-full', getStrengthColor(strength))} />
                  <span className={cn(
                    'text-xs font-medium',
                    strength === 'weak' && 'text-red-600 dark:text-red-400',
                    strength === 'medium' && 'text-yellow-600 dark:text-yellow-400',
                    strength === 'strong' && 'text-green-600 dark:text-green-400',
                    strength === 'very-strong' && 'text-emerald-600 dark:text-emerald-400'
                  )}>
                    {getStrengthLabel(strength)}
                  </span>
                </div>
              </div>
            )}
          </div>
          {state.count === 1 && passwords.length > 0 && (
            <CopyButton
              value={passwords.join('\n')}
              message={t('tool.password.allPasswordsCopied')}
            />
          )}
        </div>

        {/* AdSense - Before Generated Password */}
        <GoogleAdsenseBlock />

        <div className="h-full overflow-auto">
          {state.count === 1 ? (
            <EditorPanel
              label={t('tool.password.generatedPasswords')}
              value={passwords[0] || ''}
              onChange={() => {}}
              placeholder={t('tool.password.resultPlaceholder')}
              mode="text"
              readOnly={true}
            />
          ) : (
            <div className="border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 p-4 max-h-[400px] overflow-auto">
              {passwords.map((password, index) => {
                const pwdStrength = calculateStrength(password, charsetSize);
                return (
                  <div
                    key={index}
                    className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <code className="text-sm font-mono text-gray-900 dark:text-gray-100 break-all">
                        {password}
                      </code>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className={cn('w-2 h-2 rounded-full', getStrengthColor(pwdStrength))} />
                        <span className={cn(
                          'text-xs font-medium',
                          pwdStrength === 'weak' && 'text-red-600 dark:text-red-400',
                          pwdStrength === 'medium' && 'text-yellow-600 dark:text-yellow-400',
                          pwdStrength === 'strong' && 'text-green-600 dark:text-green-400',
                          pwdStrength === 'very-strong' && 'text-emerald-600 dark:text-emerald-400'
                        )}>
                          {getStrengthLabel(pwdStrength)}
                        </span>
                      </div>
                    </div>
                    <CopyButton
                      value={password}
                      message={t('tool.password.passwordCopied')}
                      className="ml-4"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const passwordTool: ToolModule<PasswordToolState> = {
  defaultState: DEFAULT_STATE,
  Component: PasswordTool,
};
