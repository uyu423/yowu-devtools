import { KeyField } from '@/components/common/KeyField';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18nHooks';
import type { KeyMemory } from '@/hooks/useToolState';
import { useSignatureCheck } from '../useSignatureCheck';

interface VerificationPanelProps {
  token: string;
  /** `alg` of the header, which can be missing or of any type */
  algorithm: unknown;
  verifyKey: string;
  onKeyChange: (verifyKey: string) => void;
  memory: KeyMemory;
}

export function VerificationPanel({
  token,
  algorithm,
  verifyKey,
  onKeyChange,
  memory,
}: VerificationPanelProps) {
  const { t } = useI18n();
  const alg = String(algorithm);
  const check = useSignatureCheck(token, verifyKey, alg);

  let placeholder = t('tool.jwtDecoder.enterVerificationKey');
  if (alg.startsWith('HS')) {
    placeholder = t('tool.jwtDecoder.hmacKeyPlaceholder');
  } else if (/^(RS|PS|ES)/.test(alg)) {
    placeholder = t('tool.jwtDecoder.publicKeyPlaceholder');
  }

  let error: string | undefined;
  if (check?.error) error = `${t('common.error')}: ${check.error}`;
  else if (check?.isVerified === false) {
    error = t('tool.jwtDecoder.signatureVerificationFailed');
  }

  return (
    <Panel
      title={t('tool.jwtDecoder.signatureVerification')}
      help={t('tool.jwtDecoder.signatureVerificationTooltip')}
      summary={
        <span role="status">
          {!check && <Badge>{t('tool.jwtDecoder.notVerified')}</Badge>}
          {check?.isVerified === true && (
            <Badge tone="success">{t('tool.jwtDecoder.verified')}</Badge>
          )}
          {check?.isVerified === false && (
            <Badge tone="danger">
              {t('tool.jwtDecoder.verificationFailed')}
            </Badge>
          )}
        </span>
      }
      contentClassName="space-y-3 p-3"
    >
      <KeyField
        label={t('tool.jwtDecoder.verificationKey')}
        help={t('tool.jwtDecoder.verificationKeyTooltip')}
        hint={verifyKey ? undefined : t('tool.jwtDecoder.enterKeyToVerify')}
        error={error}
        value={verifyKey}
        onChange={onKeyChange}
        placeholder={placeholder}
        memory={memory}
        isMultiline
      />
      {check?.isVerified === true && (
        <p className="text-success-text">
          {t('tool.jwtDecoder.signatureIsValid')}
        </p>
      )}
    </Panel>
  );
}
