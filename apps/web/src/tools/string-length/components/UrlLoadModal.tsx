import { useRef, useState, type KeyboardEvent } from 'react';
import { Globe } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Notice } from '@/components/common/Notice';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18nHooks';
import { validateUrl } from '../count';

/** Mounted only while it is open, so it always starts with an empty field */
export function UrlLoadModal({
  onClose,
  onLoad,
  isLoading,
  loadError,
}: {
  onClose: () => void;
  onLoad: (url: string) => Promise<void>;
  isLoading: boolean;
  /** Why the last attempt failed */
  loadError: string | null;
}) {
  const { t } = useI18n();
  const [url, setUrl] = useState('');
  const [validation, setValidation] = useState<ReturnType<typeof validateUrl>>({ isValid: true });
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    // An empty field is not an error while the user types
    setValidation(value.trim() ? validateUrl(value) : { isValid: true });
  };

  const handleSubmit = async () => {
    const result = validateUrl(url);
    setValidation(result);

    if (result.isValid) {
      await onLoad(url);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    if (!isLoading && validation.isValid && url.trim()) {
      handleSubmit();
    }
  };

  const errorKey =
    validation.error === 'urlProtocolInvalid' ? 'urlProtocolError' : 'invalidUrl';
  return (
    <Dialog
      isOpen
      onClose={onClose}
      title={t('tool.stringLength.loadFromUrl')}
      initialFocusRef={inputRef}
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            icon={Globe}
            onClick={handleSubmit}
            isLoading={isLoading}
            disabled={!validation.isValid || !url.trim()}
          >
            {isLoading ? t('common.loading') : t('tool.stringLength.loadButton')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label={t('tool.stringLength.urlInputLabel')}
          error={
            !validation.isValid && url.trim()
              ? t(`tool.stringLength.${errorKey}`)
              : undefined
          }
        >
          <Input
            ref={inputRef}
            type="url"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            onKeyDown={handleKeyDown}
            isCode
            inputMode="url"
            enterKeyHint="go"
            placeholder="https://example.com/file.txt"
            readOnly={isLoading}
          />
        </Field>
        {loadError && (
          <ErrorBanner
            message={t('tool.stringLength.urlLoadFailed')}
            details={loadError}
          />
        )}
        <Notice title={t('tool.stringLength.corsWarningTitle')}>
          {t('tool.stringLength.corsWarningDescription')}
        </Notice>
      </div>
    </Dialog>
  );
}
