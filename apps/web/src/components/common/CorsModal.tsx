import { useState } from 'react';
import { ExternalLink, Zap } from 'lucide-react';
import { Notice } from '@/components/common/Notice';
import { Button } from '@/components/ui/Button';
import { CheckboxWithLabel } from '@/components/ui/Checkbox';
import { buttonClasses, FOCUS_RING } from '@/components/ui/controlStyles';
import { Dialog } from '@/components/ui/Dialog';
import { Disclosure } from '@/components/ui/Disclosure';
import { getOrigin } from '@/hooks/useCorsAllowlist';
import { useI18n } from '@/hooks/useI18nHooks';
import { EXTENSION_STORE_URL, type ExtensionStatus } from '@/lib/extension';
import { cn } from '@/lib/utils';

/** Chrome has no extensions on these devices */
const isMobileDevice = () =>
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

interface CorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRetryWithExtension: (rememberChoice: boolean) => void;
  extensionStatus: ExtensionStatus;
  /** What the browser has blocked. API Diff sends to two servers at once. */
  targetUrls: string[];
}

/** Offers the extension after the browser blocked a request */
export function CorsModal({
  isOpen,
  onClose,
  onRetryWithExtension,
  extensionStatus,
  targetUrls,
}: CorsModalProps) {
  const { t } = useI18n();
  const [rememberChoice, setRememberChoice] = useState(true);
  const isMobile = isMobileDevice();

  const isExtensionAvailable =
    extensionStatus === 'connected' ||
    extensionStatus === 'permission-required';
  const origins = [
    ...new Set(targetUrls.map(getOrigin).filter((origin) => origin !== null)),
  ];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('tool.apiTester.corsErrorTitle')}
      footer={
        <>
          <Button onClick={onClose}>
            {isMobile ? t('common.ok') : t('common.cancel')}
          </Button>
          {!isMobile &&
            (isExtensionAvailable ? (
              <Button
                variant="primary"
                icon={Zap}
                onClick={() => onRetryWithExtension(rememberChoice)}
              >
                {t('tool.apiTester.corsRetryWithExtension')}
              </Button>
            ) : (
              <a
                href={EXTENSION_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: 'primary' })}
              >
                {t('tool.apiTester.corsInstallExtension')}
                <ExternalLink aria-hidden className="size-4 shrink-0" />
              </a>
            ))}
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <p>{t('tool.apiTester.corsErrorDescription')}</p>
        <Notice tone="info">{t('tool.apiTester.corsErrorExplanation')}</Notice>
        <Disclosure title={t('tool.apiTester.corsWhyExtension')}>
          <p className="text-muted">
            {t('tool.apiTester.corsWhyExtensionDesc')}
          </p>
        </Disclosure>

        {isMobile && (
          <Notice title={t('tool.apiTester.corsMobileNotSupported')}>
            {t('tool.apiTester.corsMobileUseDesktop')}
          </Notice>
        )}

        {!isMobile && isExtensionAvailable && origins.length > 0 && (
          <div>
            <CheckboxWithLabel
              label={t('tool.apiTester.corsRememberChoice')}
              checked={rememberChoice}
              onChange={setRememberChoice}
            />
            <p className="ml-6 text-xs [overflow-wrap:anywhere] text-muted">
              {t('tool.apiTester.corsRememberChoiceDesc').replace(
                '{origin}',
                () => origins.join(', ')
              )}
            </p>
          </div>
        )}

        <a
          href="https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS"
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'inline-flex min-h-6 items-center gap-1 rounded-sm text-link hover:underline',
            FOCUS_RING
          )}
        >
          {t('tool.apiTester.learnMoreCors')}
          <ExternalLink aria-hidden className="size-4 shrink-0" />
        </a>
      </div>
    </Dialog>
  );
}
