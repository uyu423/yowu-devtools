import { CircleCheck, CircleX } from 'lucide-react';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import type { DigestEncoding } from '@/lib/hash';
import { cn } from '@/lib/utils';

interface MacCheckProps {
  /** Empty while there is no result */
  mac: string;
  encoding: DigestEncoding;
  expected: string;
  onExpectedChange: (expected: string) => void;
}

/** Compares the calculated HMAC with the one that the user has got from elsewhere */
export function MacCheck({
  mac,
  encoding,
  expected,
  onExpectedChange,
}: MacCheckProps) {
  const { t } = useI18n();
  // Only hex digits mean the same in both cases
  const normalize = (value: string) =>
    encoding === 'hex' ? value.trim().toLowerCase() : value.trim();
  const isMatch = normalize(expected) === normalize(mac);
  const Icon = isMatch ? CircleCheck : CircleX;

  return (
    <div>
      <Field
        label={t('tool.hash.verification')}
        help={t('tool.hash.verificationTooltip')}
      >
        <Input
          value={expected}
          onChange={(event) => onExpectedChange(event.target.value)}
          placeholder={t('tool.hash.enterExpectedMacPlaceholder')}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
        />
      </Field>
      {/* Has its height also without a result, so that the ad below stays */}
      <p
        role="status"
        className={cn(
          'mt-1 flex min-h-5 items-center gap-2 text-sm font-medium',
          isMatch ? 'text-success-text' : 'text-danger-text'
        )}
      >
        {expected && mac && (
          <>
            <Icon aria-hidden className="size-4 shrink-0" />
            {t(
              isMatch
                ? 'tool.hash.verificationSuccess'
                : 'tool.hash.verificationFailed'
            )}
          </>
        )}
      </p>
    </div>
  );
}
