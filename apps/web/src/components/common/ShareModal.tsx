import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useI18n } from '@/hooks/useI18nHooks';
import { formatNumber } from '@/lib/format';
import type { Secret } from '@/lib/secrets';
import { Notice } from './Notice';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (includeSecrets: boolean) => void;
  includedFields: string[];
  excludedFields?: string[];
  isSensitive?: boolean;
  toolName: string;
  /** Whether the user is on a mobile device (affects button text) */
  isMobile?: boolean;
  /** Current URL length */
  urlLength?: number;
  /** Whether the URL is even longer than urlLength */
  isUrlLengthMinimum?: boolean;
  /** Maximum allowed URL length */
  maxUrlLength?: number;
  /** Whether the URL exceeds the maximum length */
  isUrlTooLong?: boolean;
  /** Passwords, tokens and cookies in the data. The user chooses whether to share them. */
  secrets?: Secret[];
  /** Whether only the link without the secrets is short enough */
  isTooLongWithSecrets?: boolean;
}

const FieldName = ({ children }: { children: string }) => (
  <code className="rounded-sm bg-surface-muted px-1.5 text-xs break-all">
    {children}
  </code>
);

/** Shows which data a share link will contain */
export function ShareModal({
  isOpen,
  onClose,
  onConfirm,
  includedFields,
  excludedFields = [],
  isSensitive = false,
  toolName,
  isMobile = false,
  urlLength = 0,
  isUrlLengthMinimum = false,
  maxUrlLength = 8000,
  isUrlTooLong = false,
  secrets = [],
  isTooLongWithSecrets = false,
}: ShareModalProps) {
  const { t, locale } = useI18n();
  const hasSecrets = secrets.length > 0;
  const confirmLabel = hasSecrets
    ? isMobile
      ? t('shareModal.shareWithoutSecrets')
      : t('shareModal.copyWithoutSecrets')
    : isMobile
      ? t('shareModal.generateShareLink')
      : t('shareModal.copyLink');

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('shareModal.title').replace('{toolName}', toolName)}
      description={hasSecrets ? t('shareModal.secretsFound') : undefined}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          {hasSecrets && (
            <Button
              onClick={() => onConfirm(true)}
              disabled={isTooLongWithSecrets}
            >
              {isMobile
                ? t('shareModal.shareWithSecrets')
                : t('shareModal.copyWithSecrets')}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => onConfirm(false)}
            disabled={isUrlTooLong}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        {isUrlTooLong && (
          <Notice tone="danger" title={t('shareModal.urlTooLongTitle')}>
            {t('shareModal.urlTooLongDescription')
              .replace(
                '{length}',
                `${isUrlLengthMinimum ? '> ' : ''}${formatNumber(urlLength, locale)}`
              )
              .replace('{maxLength}', formatNumber(maxUrlLength, locale))}
          </Notice>
        )}
        {isSensitive && (
          <Notice title={t('shareModal.sensitiveWarningTitle')}>
            {t('shareModal.sensitiveWarningDescription')}
          </Notice>
        )}
        {hasSecrets && (
          <Notice title={t('shareModal.secretsTitle')}>
            <ul className="my-1 space-y-1 text-foreground">
              {secrets.map(({ name, kind }) => (
                <li key={`${kind} ${name}`}>
                  <FieldName>{name}</FieldName>{' '}
                  <span className="text-xs">
                    ({t(`shareModal.secretKind.${kind}`)})
                  </span>
                </li>
              ))}
            </ul>
            <p>{t('shareModal.secretsDescription')}</p>
            {isTooLongWithSecrets && !isUrlTooLong && (
              <p>{t('shareModal.tooLongWithSecrets')}</p>
            )}
          </Notice>
        )}

        <div>
          <p className="mb-1 font-semibold">
            {t('shareModal.includedInShareLink')}
          </p>
          <ul className="space-y-1">
            {includedFields.map((field) => (
              <li key={field}>
                <FieldName>{field}</FieldName>
              </li>
            ))}
          </ul>
        </div>

        {excludedFields.length > 0 && (
          <div>
            <p className="mb-1 font-semibold">
              {t('shareModal.excludedUiOnly')}
            </p>
            <ul className="space-y-1 text-muted">
              {excludedFields.map((field) => (
                <li key={field}>
                  <FieldName>{field}</FieldName>{' '}
                  <span className="text-xs">({t('shareModal.notShared')})</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="border-t border-line pt-3 text-xs text-muted">
          {t('shareModal.footerNote')}
        </p>
      </div>
    </Dialog>
  );
}
