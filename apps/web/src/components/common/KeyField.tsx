import { useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Input, Textarea } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { useI18n } from '@/hooks/useI18nHooks';
import type { KeyMemory } from '@/hooks/useToolState';
import { cn } from '@/lib/utils';
import { Notice } from './Notice';

interface KeyFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** From `useToolState` with `keyField` */
  memory: KeyMemory;
  placeholder?: string;
  help?: string;
  hint?: string;
  error?: string;
  /** Also takes keys with line breaks. A public key in PEM format is not hidden. */
  isMultiline?: boolean;
  /** More buttons for the key, next to the field */
  actions?: ReactNode;
}

/** Secret key: hidden until the user shows it, and stored only on request */
export function KeyField({
  label,
  value,
  onChange,
  memory,
  placeholder,
  help,
  hint,
  error,
  isMultiline = false,
  actions,
}: KeyFieldProps) {
  const { t } = useI18n();
  const [isShown, setIsShown] = useState(false);
  const isPublic = isMultiline && value.includes('-----BEGIN PUBLIC KEY');
  const control = {
    value,
    placeholder,
    autoComplete: 'off',
    // Not trimmed: spaces can be part of a secret
    isCode: true,
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {memory.isLegacy && (
        <Notice tone="info" title={t('common.secretKey.legacyTitle')}>
          {t('common.secretKey.legacy')}
        </Notice>
      )}
      <Field label={label} help={help} hint={hint} error={error}>
        <div className="flex flex-wrap items-start gap-2">
          <div className="flex min-w-48 flex-1 items-start gap-1">
            {isMultiline ? (
              <Textarea
                {...control}
                rows={3}
                onChange={(event) => onChange(event.target.value)}
                className={cn(
                  'font-mono',
                  value &&
                    !isShown &&
                    !isPublic &&
                    '[-webkit-text-security:disc]'
                )}
              />
            ) : (
              <Input
                {...control}
                type={isShown ? 'text' : 'password'}
                onChange={(event) => onChange(event.target.value)}
                className="font-mono"
              />
            )}
            <IconButton
              icon={isShown ? EyeOff : Eye}
              label={t(
                isShown ? 'common.secretKey.hide' : 'common.secretKey.show'
              )}
              onClick={() => setIsShown(!isShown)}
              disabled={isPublic}
            />
          </div>
          {actions}
        </div>
      </Field>
      <div>
        <Switch
          label={t('common.secretKey.remember')}
          checked={memory.isRemembered}
          onChange={memory.setRemembered}
        />
        <p className="text-xs text-muted">
          {t(
            memory.isRemembered
              ? 'common.secretKey.remembered'
              : 'common.secretKey.notRemembered'
          )}
        </p>
      </div>
    </div>
  );
}
