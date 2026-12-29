/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { FIELD_CLASSES, FIELD_HEIGHTS } from '@/components/ui/controlStyles';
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
import { base64UrlEncode } from '@/lib/jwtUtils';

interface JwtEncoderState {
  headerJson: string;
  payloadJson: string;
  algorithm: 'none' | 'HS256' | 'HS384' | 'HS512';
  secretKey: string; // For HMAC signing
}

const DEFAULT_STATE: JwtEncoderState = {
  headerJson: JSON.stringify({ alg: 'none', typ: 'JWT' }, null, 2),
  payloadJson: JSON.stringify({ sub: '1234567890', name: 'John Doe' }, null, 2),
  algorithm: 'none',
  secretKey: '',
};

const HMAC_HASHES: Record<string, string> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
};

function parseJson(json: string): { value?: unknown; isValid: boolean } {
  try {
    return { value: JSON.parse(json), isValid: true };
  } catch {
    return { isValid: false };
  }
}

function parseHeader(json: string): Record<string, unknown> | null {
  const { value } = parseJson(json);
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function signHmac(message: string, hash: string, secretKey: string) {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secretKey),
    { name: 'HMAC', hash },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    encoder.encode(message)
  );
  // Uint8Array를 Base64로 직접 변환 (더 안전하고 효율적)
  const binary = Array.from(new Uint8Array(signature), (byte) =>
    String.fromCharCode(byte)
  ).join('');
  const signatureB64 = btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${message}.${signatureB64}`;
}

const JwtEncoderTool: React.FC = () => {
  const { t } = useI18n();
  const algorithmId = React.useId();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<JwtEncoderState>('jwt-encoder', DEFAULT_STATE);
  
  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.jwtEncoder.title'),
    isSensitive: true,
  });

  const header = useMemo(() => parseHeader(state.headerJson), [state.headerJson]);
  const payload = useMemo(() => parseJson(state.payloadJson), [state.payloadJson]);

  // The header decides how the token is signed, so the form follows it.
  // Without "alg" in the header, the selected algorithm applies.
  const algorithm =
    header?.alg === undefined ? state.algorithm : String(header.alg);
  const isUnsigned = algorithm === 'none';
  const hash = Object.hasOwn(HMAC_HASHES, algorithm)
    ? HMAC_HASHES[algorithm]
    : null;
  const isSupported = isUnsigned || hash !== null;

  const inputError = useMemo((): {
    field?: 'header' | 'payload';
    message: string;
  } | null => {
    if (!header) {
      return { field: 'header', message: t('tool.jwtEncoder.invalidHeaderJson') };
    }
    if (!payload.isValid) {
      return { field: 'payload', message: t('tool.jwtEncoder.invalidPayloadJson') };
    }
    if (!isSupported) {
      return {
        field: 'header',
        message: t('tool.jwtEncoder.unsupportedAlgorithm').replace(
          '{alg}',
          () => algorithm
        ),
      };
    }
    if (!isUnsigned && !state.secretKey) {
      return { message: t('tool.jwtEncoder.secretKeyRequired') };
    }
    return null;
  }, [header, payload, isSupported, isUnsigned, algorithm, state.secretKey, t]);

  const message = useMemo(
    () =>
      inputError
        ? null
        : `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
            JSON.stringify(payload.value)
          )}`,
    [inputError, header, payload]
  );

  const [signing, setSigning] = React.useState<{
    token: string | null;
    failed: boolean;
  }>({ token: null, failed: false });

  React.useEffect(() => {
    if (message === null || hash === null) return;

    // An older signature must not replace a newer one
    let isCurrent = true;
    signHmac(message, hash, state.secretKey).then(
      (token) => isCurrent && setSigning({ token, failed: false }),
      () => isCurrent && setSigning({ token: null, failed: true })
    );
    return () => {
      isCurrent = false;
    };
  }, [message, hash, state.secretKey]);

  let finalToken: string | null = null;
  if (message !== null) {
    finalToken = isUnsigned ? `${message}.` : signing.token;
  }
  const signingFailed = message !== null && !isUnsigned && signing.failed;
  const encodeError =
    inputError?.message ??
    (signingFailed ? t('tool.jwtEncoder.signingFailed') : null);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.jwtEncoder.title')}
        description={t('tool.jwtEncoder.description')}
        onReset={resetState}
        onShare={handleShare}
      />

      <div className="flex flex-col gap-6">
        <div className="grid gap-6 xl:grid-cols-2">
          {/* Header Input */}
          <EditorPanel
            title={t('tool.jwtEncoder.headerJson')}
            titleTooltip={t('tool.jwtEncoder.headerJsonTooltip')}
            value={state.headerJson}
            onChange={(val) => updateState({ headerJson: val })}
            placeholder='{"alg":"HS256","typ":"JWT"}'
            className="h-32 xl:h-41"
            status={inputError?.field === 'header' ? 'error' : 'default'}
          />

          {/* Payload Input */}
          <EditorPanel
            title={t('tool.jwtEncoder.payloadJson')}
            titleTooltip={t('tool.jwtEncoder.payloadJsonTooltip')}
            value={state.payloadJson}
            onChange={(val) => updateState({ payloadJson: val })}
            placeholder='{"sub":"1234567890","name":"John Doe"}'
            className="h-36 xl:h-41"
            status={inputError?.field === 'payload' ? 'error' : 'default'}
          />
        </div>

        {/* Algorithm Selection */}
        <div className="flex flex-col gap-1">
          <OptionLabel tooltip={t('tool.jwtEncoder.algorithmTooltip')}>
            <label htmlFor={algorithmId} className="text-sm font-medium">
              {t('tool.jwtEncoder.algorithm')}
            </label>
          </OptionLabel>
          <select
            id={algorithmId}
            aria-describedby={`${algorithmId}-note`}
            value={algorithm}
            onChange={(e) => {
              const newAlg = e.target.value as JwtEncoderState['algorithm'];
              updateState({ algorithm: newAlg });
              // Header JSON의 alg 필드도 자동 업데이트
              try {
                const header = JSON.parse(state.headerJson);
                header.alg = newAlg;
                updateState({ headerJson: JSON.stringify(header, null, 2) });
              } catch {
                // Header JSON 파싱 실패 시 무시
              }
            }}
            className={cn(FIELD_CLASSES, FIELD_HEIGHTS.md)}
          >
            {!isSupported && (
              <option value={algorithm} disabled>
                {algorithm}
              </option>
            )}
            <option value="none">{t('tool.jwtEncoder.noneUnsigned')}</option>
            <option value="HS256">HS256</option>
            <option value="HS384">HS384</option>
            <option value="HS512">HS512</option>
          </select>
          <p id={`${algorithmId}-note`} className="text-xs text-muted">
            {t('tool.jwtEncoder.algorithmNote')}
          </p>
        </div>

        {/* Secret Key Input (for HMAC) */}
        {hash !== null && (
          <Field
            label={t('tool.jwtEncoder.secretKey')}
            help={t('tool.jwtEncoder.secretKeyTooltip')}
          >
            <Input
              value={state.secretKey}
              onChange={(e) => updateState({ secretKey: e.target.value })}
              placeholder={t('tool.jwtEncoder.secretKeyPlaceholder')}
            />
          </Field>
        )}

        {/* Error or token. An error has the space of the token, so that the ad below stays. */}
        <div className="min-h-32 xl:min-h-41">
          {encodeError && <ErrorBanner message={encodeError} />}
          {finalToken && (
            <EditorPanel
              title={t('tool.jwtEncoder.encodedJwtToken')}
              actions={<CopyButton value={finalToken} size="sm" />}
              value={finalToken}
              className="h-32 xl:h-41"
              readOnly
            />
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />
      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const jwtEncoderTool: ToolModule<JwtEncoderState> = {
  defaultState: DEFAULT_STATE,
  Component: JwtEncoderTool,
};
