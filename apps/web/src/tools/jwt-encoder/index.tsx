/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolDefinition } from '@/tools/types';
import { Key, Copy, HelpCircle } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Tooltip } from '@/components/ui/Tooltip';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useTitle } from '@/hooks/useTitle';
import { useI18n } from '@/hooks/useI18nHooks';
import { copyToClipboard } from '@/lib/clipboard';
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
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<JwtEncoderState>('jwt-encoder', DEFAULT_STATE);
  
  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.jwtEncoder.title'),
    isSensitive: true,
  });
  
  useTitle(t('tool.jwtEncoder.title'));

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

  const handleCopyToken = () => {
    if (finalToken) {
      copyToClipboard(finalToken, t('common.copiedToClipboard'), t('common.unableToCopy'));
    }
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.jwtEncoder.title')}
        description={t('tool.jwtEncoder.description')}
        onReset={resetState}
        onShare={handleShare}
      />

      <div className="flex-1 flex flex-col gap-6">
        {/* Header Input */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
              <span>{t('tool.jwtEncoder.headerJson')}</span>
              <Tooltip content={t('tool.jwtEncoder.headerJsonTooltip')} position="bottom" nowrap={false}>
                <HelpCircle className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 cursor-help" />
              </Tooltip>
            </label>
          </div>
          <EditorPanel
            title=""
            value={state.headerJson}
            onChange={(val) => updateState({ headerJson: val })}
            placeholder='{"alg":"HS256","typ":"JWT"}'
            className="h-32"
            status={inputError?.field === 'header' ? 'error' : 'default'}
          />
        </div>

        {/* Payload Input */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
              <span>{t('tool.jwtEncoder.payloadJson')}</span>
              <Tooltip content={t('tool.jwtEncoder.payloadJsonTooltip')} position="bottom" nowrap={false}>
                <HelpCircle className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 cursor-help" />
              </Tooltip>
            </label>
          </div>
          <EditorPanel
            title=""
            value={state.payloadJson}
            onChange={(val) => updateState({ payloadJson: val })}
            placeholder='{"sub":"1234567890","name":"John Doe"}'
            className="h-32"
            status={inputError?.field === 'payload' ? 'error' : 'default'}
          />
        </div>

        {/* Algorithm Selection */}
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
            <span>{t('tool.jwtEncoder.algorithm')}</span>
            <Tooltip content={t('tool.jwtEncoder.algorithmTooltip')} position="bottom" nowrap={false}>
              <HelpCircle className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 cursor-help" />
            </Tooltip>
            <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">
              {t('tool.jwtEncoder.algorithmNote')}
            </span>
          </label>
          <select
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
            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-gray-100"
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
        </div>

        {/* Secret Key Input (for HMAC) */}
        {hash !== null && (
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
              <span>{t('tool.jwtEncoder.secretKey')}</span>
              <Tooltip content={t('tool.jwtEncoder.secretKeyTooltip')} position="bottom" nowrap={false}>
                <HelpCircle className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 cursor-help" />
              </Tooltip>
            </label>
            <input
              type="text"
              value={state.secretKey}
              onChange={(e) => updateState({ secretKey: e.target.value })}
              placeholder={t('tool.jwtEncoder.secretKeyPlaceholder')}
              className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-gray-100"
            />
          </div>
        )}

        {encodeError && <ErrorBanner message={encodeError} />}

        {/* AdSense - Before Encoded JWT Token */}
        <GoogleAdsenseBlock />

        {/* Encoded Token Output */}
        {finalToken && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('tool.jwtEncoder.encodedJwtToken')}
              </label>
              <button
                onClick={handleCopyToken}
                className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                title={t('common.copy')}
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <EditorPanel
              title=""
              value={finalToken}
              onChange={() => {}} // Read-only
              placeholder=""
              className="h-32"
              readOnly
            />
          </div>
        )}
      </div>
      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const jwtEncoderTool: ToolDefinition<JwtEncoderState> = {
  id: 'jwt-encoder',
  title: 'JWT Encoder',
  description: 'Encode JSON Web Tokens',
  icon: Key,
  path: '/jwt-encoder',
  keywords: ['jwt', 'token', 'encode', 'json', 'web', 'token', 'encoder', 'sign'],
  category: 'parser',
  defaultState: DEFAULT_STATE,
  Component: JwtEncoderTool,
};
