import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { KeyField } from '@/components/common/KeyField';
import { Panel } from '@/components/common/Panel';
import { ResultPanel } from '@/components/common/ResultPanel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { Field } from '@/components/ui/Field';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { trackToolUse } from '@/lib/analytics';
import { encodeDigest, type DigestEncoding, type HashAlgorithm } from '@/lib/hash';
import { MacCheck } from './components/MacCheck';
import { SourceInput } from './components/SourceInput';
import { createRandomKey, decodeKey, isKeyMissing } from './key';
import {
  DEFAULT_STATE,
  shareStateFilter,
  type HashToolState,
  type KeyEncoding,
} from './state';
import { useDigest, type DigestRequest } from './useDigest';

/** Pause in typing after which long text is hashed and a wrong key is reported */
const TYPING_PAUSE = 300;

const ALGORITHMS: { value: HashAlgorithm; label: string }[] = [
  { value: 'MD5', label: 'MD5' },
  { value: 'SHA-1', label: 'SHA-1' },
  { value: 'SHA-256', label: 'SHA-256' },
  { value: 'SHA-512', label: 'SHA-512' },
];
const OUTPUT_ENCODINGS: { value: DigestEncoding; label: string }[] = [
  { value: 'hex', label: 'Hex' },
  { value: 'base64', label: 'Base64' },
  { value: 'base64url', label: 'Base64URL' },
];

export function HashTool() {
  const {
    state,
    updateState,
    resetState,
    keyMemory,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<HashToolState>('hash', 'hash', DEFAULT_STATE, {
    shareStateFilter,
    keyField: 'hmacKeyText',
  });
  const { mode, text, algorithm, outputEncoding, hmacKeyText, hmacKeyEncoding } =
    state;
  // Neither stored nor shared
  const [file, setFile] = useState<File | null>(null);
  const isHmac = mode === 'hmac';

  const isTextSettled = useDebouncedValue(text, TYPING_PAUSE) === text;
  const isKeySettled =
    useDebouncedValue(hmacKeyText, TYPING_PAUSE) === hmacKeyText;

  const needsKey = isHmac && isKeyMissing(hmacKeyText, hmacKeyEncoding);
  const { bytes: key, error: keyError } = useMemo(
    () =>
      isHmac
        ? decodeKey(hmacKeyText, hmacKeyEncoding)
        : { bytes: undefined, error: undefined },
    [isHmac, hmacKeyText, hmacKeyEncoding]
  );
  const source = file ?? text;
  const request = useMemo<DigestRequest | null>(
    () =>
      // Never pass off the plain hash as an HMAC
      source && !needsKey && !keyError ? { source, algorithm, key } : null,
    [source, needsKey, keyError, algorithm, key]
  );
  const outcome = useDigest(request, isTextSettled && isKeySettled);
  const result = outcome?.digest
    ? encodeDigest(outcome.digest, outputEncoding)
    : '';

  let error: string | undefined;
  if (outcome && !outcome.digest) {
    error =
      outcome.error instanceof Error
        ? outcome.error.message
        : t(
            file
              ? 'tool.hash.failedToCalculateFileHash'
              : 'tool.hash.failedToCalculateHash'
          );
  }

  const handleFileChange = (next: File | null) => {
    setFile(next);
    if (next) trackToolUse('hash');
  };

  const generateKey = () => {
    try {
      updateState({ hmacKeyText: createRandomKey(), hmacKeyEncoding: 'hex' });
      toast.success(t('tool.hash.randomKeyGenerated'));
    } catch {
      toast.error(t('tool.hash.failedToGenerateKey'));
    }
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.hash.title')}
        description={t('tool.hash.description')}
        onReset={() => {
          resetState();
          setFile(null);
        }}
        onShare={() => {
          if (file) toast.error(t('tool.hash.fileSharingNotSupported'));
          else handleShare();
        }}
      />
      <ShareModal {...shareModalProps} />

      <div className="flex flex-col gap-4">
        <SourceInput
          text={text}
          onTextChange={(value) => updateState({ text: value })}
          file={file}
          onFileChange={handleFileChange}
        />

        <ActionBar>
          <div className="flex flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.hash.modeTooltip')}>
              {t('tool.hash.mode')}
            </OptionLabel>
            <SegmentedControl
              label={t('tool.hash.mode')}
              options={[
                { value: 'hash' as const, label: t('tool.hash.modeHash') },
                { value: 'hmac' as const, label: t('tool.hash.modeHmac') },
              ]}
              value={mode}
              onChange={(value) => updateState({ mode: value })}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.hash.algorithmTooltip')}>
              {t('tool.hash.algorithm')}
            </OptionLabel>
            <Select
              label={t('tool.hash.algorithm')}
              size="md"
              value={algorithm}
              onChange={(value) => updateState({ algorithm: value })}
              options={ALGORITHMS}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OptionLabel tooltip={t('tool.hash.outputEncodingTooltip')}>
              {t('tool.hash.outputEncoding')}
            </OptionLabel>
            <Select
              label={t('tool.hash.outputEncoding')}
              size="md"
              value={outputEncoding}
              onChange={(value) => updateState({ outputEncoding: value })}
              options={OUTPUT_ENCODINGS}
            />
          </div>
        </ActionBar>

        {isHmac && (
          <Panel contentClassName="grid gap-4 p-3 md:grid-cols-[14rem_minmax(0,1fr)]">
            <Field
              label={t('tool.hash.keyEncoding')}
              help={t('tool.hash.keyEncodingTooltip')}
            >
              <Select<KeyEncoding>
                size="md"
                value={hmacKeyEncoding}
                onChange={(value) => updateState({ hmacKeyEncoding: value })}
                options={[
                  { value: 'raw', label: t('tool.hash.rawTextUtf8') },
                  { value: 'hex', label: 'Hex' },
                  { value: 'base64', label: 'Base64' },
                ]}
              />
            </Field>
            <KeyField
              label={t('tool.hash.hmacKey')}
              value={hmacKeyText}
              onChange={(value) => updateState({ hmacKeyText: value })}
              placeholder={t('tool.hash.enterHmacKeyPlaceholder')}
              hint={needsKey ? t('tool.hash.hmacKeyRequired') : undefined}
              // A key is often invalid for a moment while it is typed
              error={
                keyError && isKeySettled ? t(`tool.hash.${keyError}`) : undefined
              }
              memory={keyMemory}
              actions={
                <>
                  <CopyButton
                    value={hmacKeyText}
                    label={t('common.copyItem').replace(
                      '{name}',
                      t('tool.hash.hmacKey')
                    )}
                  />
                  <Button icon={RefreshCw} onClick={generateKey}>
                    {t('tool.hash.generateRandom')}
                  </Button>
                </>
              }
            />
          </Panel>
        )}

        {/* Holds the longest hash on a phone and an error, so that the ad below stays */}
        <div className="h-40 sm:h-30">
          {error ? (
            <ErrorBanner message={error} />
          ) : (
            <ResultPanel
              title={t('tool.hash.hashResult')}
              value={result}
              copyMessage={t('common.copiedToClipboard')}
              placeholder={t('tool.hash.resultPlaceholder')}
              isProcessing={request !== null && !outcome}
              className="h-full"
            />
          )}
        </div>

        {isHmac && (
          <MacCheck
            mac={result}
            encoding={outputEncoding}
            expected={state.expectedMac}
            onExpectedChange={(expectedMac) => updateState({ expectedMac })}
          />
        )}

        <div className="space-y-2 text-xs text-muted">
          <p>
            <strong className="text-foreground">{t('tool.hash.note')}:</strong>{' '}
            {t('tool.hash.securityNote')}
          </p>
          {(algorithm === 'MD5' || algorithm === 'SHA-1') && (
            <p className="text-warning-text">
              <strong>{t('tool.hash.securityWarning')}:</strong>{' '}
              {t('tool.hash.algorithmWarning').replace('{algorithm}', algorithm)}
            </p>
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
}
