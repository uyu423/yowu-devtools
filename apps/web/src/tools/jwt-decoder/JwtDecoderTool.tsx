import { useMemo } from 'react';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToolSetup } from '@/hooks/useToolSetup';
import { JwtPartPanel } from './components/JwtPartPanel';
import { ValidationPanel } from './components/ValidationPanel';
import { VerificationPanel } from './components/VerificationPanel';
import { decodeJwt, type DecodeError } from './decode';
import { DEFAULT_STATE, type JwtDecoderState } from './state';

const ERROR_TEXTS: Record<DecodeError, string> = {
  format: 'tool.jwtDecoder.invalidJwtFormat',
  header: 'tool.jwtDecoder.failedToDecodeHeader',
  headerNotObject: 'tool.jwtDecoder.headerNotObject',
  payload: 'tool.jwtDecoder.failedToDecodePayload',
  payloadNotObject: 'tool.jwtDecoder.payloadNotObject',
};

export function JwtDecoderTool() {
  const {
    state: { token, verifyKey },
    updateState,
    resetState,
    keyMemory,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<JwtDecoderState>('jwt-decoder', 'jwtDecoder', DEFAULT_STATE, {
    // The token itself lets others act as the user
    isSensitive: true,
    keyField: 'verifyKey',
  });

  const { jwt, error } = useMemo(
    () => (token ? decodeJwt(token) : { jwt: undefined, error: undefined }),
    [token]
  );

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.jwtDecoder.title')}
        description={t('tool.jwtDecoder.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      <EditorPanel
        title={t('tool.jwtDecoder.jwtToken')}
        titleTooltip={t('tool.jwtDecoder.jwtTokenTooltip')}
        value={token}
        onChange={(value) => updateState({ token: value })}
        placeholder={t('tool.jwtDecoder.tokenPlaceholder')}
        className="h-32 shrink-0"
        status={error ? 'error' : 'default'}
      />

      {/* One height for all states, so that the ad below stays */}
      <div className="mt-4 h-112 shrink-0 xl:h-[max(20rem,40dvh)]">
        {error && <ErrorBanner message={t(ERROR_TEXTS[error])} />}
        {!token && (
          <EmptyState className="h-full rounded-lg border border-line bg-surface">
            {t('tool.jwtDecoder.enterTokenToDecode')}
          </EmptyState>
        )}
        {jwt && (
          <div className="grid h-full grid-rows-2 gap-4 xl:grid-cols-2 xl:grid-rows-1">
            <JwtPartPanel
              title={t('tool.jwtDecoder.header')}
              help={t('tool.jwtDecoder.headerTooltip')}
              value={jwt.header}
              raw={jwt.raw.header}
            />
            <JwtPartPanel
              title={t('tool.jwtDecoder.payload')}
              help={t('tool.jwtDecoder.payloadTooltip')}
              value={jwt.payload}
              raw={jwt.raw.payload}
            />
          </div>
        )}
      </div>

      <GoogleAdsenseBlock />

      {jwt && (
        <div className="flex flex-col gap-4">
          {/* A new token is compared with the current time */}
          <ValidationPanel key={token} payload={jwt.payload} />
          <VerificationPanel
            token={token}
            algorithm={jwt.header.alg}
            verifyKey={verifyKey}
            onKeyChange={(value) => updateState({ verifyKey: value })}
            memory={keyMemory}
          />
          <Panel
            title={t('tool.jwtDecoder.signature')}
            help={t('tool.jwtDecoder.signatureTooltip')}
            actions={
              <CopyButton
                value={jwt.raw.signature}
                label={t('common.copyItem').replace(
                  '{name}',
                  t('tool.jwtDecoder.signature')
                )}
                size="sm"
                className="pointer-coarse:size-11"
              />
            }
            contentClassName="space-y-2 p-3"
          >
            <p translate="no" className="font-mono break-all">
              {jwt.raw.signature}
            </p>
            <p className="text-xs text-muted">
              {t('tool.jwtDecoder.signatureNote')}
            </p>
          </Panel>
        </div>
      )}
    </div>
  );
}
