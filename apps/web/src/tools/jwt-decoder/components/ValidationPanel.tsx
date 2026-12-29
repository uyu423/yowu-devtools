import { useState } from 'react';
import { Panel } from '@/components/common/Panel';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18nHooks';
import { checkTimes, formatClaimTime, type DecodedJwt } from '../decode';

/** Compares the time claims with the time at which the component was mounted */
export function ValidationPanel({ payload }: Pick<DecodedJwt, 'payload'>) {
  const { t, locale } = useI18n();
  const [openedAt] = useState(() => Date.now() / 1000);
  const { isExpired, isNotYetValid, isValid } = checkTimes(payload, openedAt);
  const { exp, nbf, iat } = payload;

  const describe = (key: string, claim: unknown) =>
    t(key).replace('{time}', () => formatClaimTime(claim, locale));

  return (
    <Panel
      title={t('tool.jwtDecoder.validationStatus')}
      help={t('tool.jwtDecoder.validationStatusTooltip')}
      summary={
        isValid ? (
          <Badge tone="success">{t('tool.jwtDecoder.valid')}</Badge>
        ) : (
          <Badge tone="danger">{t('tool.jwtDecoder.invalid')}</Badge>
        )
      }
      contentClassName="space-y-1 p-3"
    >
      {isExpired && (
        <p className="text-danger-text">
          {t('tool.jwtDecoder.tokenExpired')}
          {exp != null && (
            <span className="ml-2 text-xs text-muted">
              ({describe('tool.jwtDecoder.expiredAt', exp)})
            </span>
          )}
        </p>
      )}
      {isNotYetValid && (
        <p className="text-danger-text">
          {t('tool.jwtDecoder.tokenNotYetValid')}
          <span className="ml-2 text-xs text-muted">
            ({describe('tool.jwtDecoder.validFrom', nbf)})
          </span>
        </p>
      )}
      {isValid && (
        <p className="text-success-text">{t('tool.jwtDecoder.tokenIsValid')}</p>
      )}
      {iat != null && (
        <p className="text-muted">{describe('tool.jwtDecoder.issuedAt', iat)}</p>
      )}
    </Panel>
  );
}
