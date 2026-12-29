/* eslint-disable react-refresh/only-export-components */
import React, { useMemo } from 'react';
import type { ToolModule } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Badge } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Input';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useI18n } from '@/hooks/useI18nHooks';
import { useResolvedTheme } from '@/hooks/useThemeHooks';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { JsonView, defaultStyles } from 'react-json-view-lite';
import 'react-json-view-lite/dist/index.css';
import { base64UrlDecode, verifyJwtSignature } from '@/lib/jwtUtils';

interface JwtDecoderState {
  token: string;
  verifyKey: string; // HMAC secret or RSA/ECDSA public key
}

const DEFAULT_STATE: JwtDecoderState = {
  token: '',
  verifyKey: '',
};

interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  raw: {
    header: string;
    payload: string;
    signature: string;
  };
}

/** RFC 7519: header and claims set are JSON objects */
const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const formatTime = (seconds: number) =>
  new Date(seconds * 1000).toLocaleString();

/** Compares the time claims with the time at which the component was mounted */
const ValidationStatus: React.FC<{ payload: DecodedJwt['payload'] }> = ({ payload }) => {
  const { t } = useI18n();
  const [openedAt] = React.useState(() => Date.now() / 1000);
  const expiryTime = payload.exp as number | undefined;
  const issuedAt = payload.iat as number | undefined;
  const notBefore = payload.nbf as number | undefined;

  // RFC 7519: not valid "on or after" the expiration time
  const isExpired = expiryTime !== undefined && expiryTime <= openedAt;
  const isNotYetValid = notBefore !== undefined && notBefore > openedAt;
  const isValid = !isExpired && !isNotYetValid;

  return (
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
        <OptionLabel tooltip={t('tool.jwtDecoder.validationStatusTooltip')}>
          <h2 className="text-sm font-semibold">
            {t('tool.jwtDecoder.validationStatus')}
          </h2>
        </OptionLabel>
        {isValid ? (
          <Badge tone="success">{t('tool.jwtDecoder.valid')}</Badge>
        ) : (
          <Badge tone="danger">{t('tool.jwtDecoder.invalid')}</Badge>
        )}
      </div>
      <div className="space-y-2 text-sm">
        {isExpired && (
          <div className="text-red-600 dark:text-red-400">
            {t('tool.jwtDecoder.tokenExpired')}
            {expiryTime != null && (
              <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                ({t('tool.jwtDecoder.expiredAt').replace('{time}', formatTime(expiryTime))})
              </span>
            )}
          </div>
        )}
        {isNotYetValid && (
          <div className="text-orange-600 dark:text-orange-400">
            {t('tool.jwtDecoder.tokenNotYetValid')}
            {notBefore && (
              <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                ({t('tool.jwtDecoder.validFrom').replace('{time}', formatTime(notBefore))})
              </span>
            )}
          </div>
        )}
        {isValid && (
          <div className="text-emerald-600 dark:text-emerald-400">
            {t('tool.jwtDecoder.tokenIsValid')}
          </div>
        )}
        {issuedAt != null && (
          <div className="text-gray-600 dark:text-gray-400">
            {t('tool.jwtDecoder.issuedAt').replace('{time}', formatTime(issuedAt))}
          </div>
        )}
      </div>
    </div>
  );
};

const JwtDecoderTool: React.FC = () => {
  const { t } = useI18n();
  const resolvedTheme = useResolvedTheme();
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } =
    useToolState<JwtDecoderState>('jwt-decoder', DEFAULT_STATE);
  
  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.jwtDecoder.title'),
    isSensitive: true,
  });

  const isDark = resolvedTheme === 'dark';

  const jsonViewStyles = React.useMemo(
    () => ({
      ...defaultStyles,
      container: `${defaultStyles.container} text-sm font-mono ${
        isDark ? 'text-gray-100' : 'text-gray-900'
      }`,
      childFieldsContainer: `${
        defaultStyles.childFieldsContainer ?? ''
      } child-fields-container`,
    }),
    [isDark]
  );

  const decoded = useMemo((): DecodedJwt | null => {
    if (!state.token) {
      return null;
    }

    try {
      const parts = state.token.trim().split('.');
      if (parts.length !== 3) {
        throw new Error(t('tool.jwtDecoder.invalidJwtFormat'));
      }

      const [headerRaw, payloadRaw, signatureRaw] = parts;

      // Base64URL 디코딩
      const headerJson = base64UrlDecode(headerRaw);
      const payloadJson = base64UrlDecode(payloadRaw);

      const header = JSON.parse(headerJson);
      const payload = JSON.parse(payloadJson);
      if (!isJsonObject(header) || !isJsonObject(payload)) {
        return null;
      }

      return {
        header,
        payload,
        signature: signatureRaw,
        raw: {
          header: headerRaw,
          payload: payloadRaw,
          signature: signatureRaw,
        },
      };
    } catch {
      return null;
    }
  }, [state.token, t]);

  const [lastVerification, setLastVerification] = React.useState<{
    token: string;
    verifyKey: string;
    verified: boolean;
    error?: string;
  } | null>(null);

  // A result is only shown for the token and key it was made with
  const signatureVerification: { verified: boolean | null; error?: string } =
    lastVerification?.token === state.token &&
    lastVerification.verifyKey === state.verifyKey
      ? lastVerification
      : { verified: null };

  React.useEffect(() => {
    const { token, verifyKey } = state;
    if (!decoded || !verifyKey) return;

    let isCurrent = true;
    const verifySignature = async () => {
      let result: { verified: boolean; error?: string };
      try {
        const alg = decoded.header.alg as string;
        result = { verified: await verifyJwtSignature(token.trim(), verifyKey, alg) };
      } catch (error) {
        result = { verified: false, error: (error as Error).message };
      }
      // A late result must not replace the one for the current token and key
      if (isCurrent) setLastVerification({ token, verifyKey, ...result });
    };

    verifySignature();
    return () => {
      isCurrent = false;
    };
  }, [decoded, state]);

  const error = useMemo((): string | null => {
    if (!state.token) {
      return null;
    }

    try {
      const parts = state.token.trim().split('.');
      if (parts.length !== 3) {
        return t('tool.jwtDecoder.invalidJwtFormatDetails');
      }

      const [headerRaw, payloadRaw] = parts;

      try {
        const headerJson = base64UrlDecode(headerRaw);
        if (!isJsonObject(JSON.parse(headerJson))) {
          return t('tool.jwtDecoder.headerNotObject');
        }
      } catch {
        return t('tool.jwtDecoder.failedToDecodeHeader');
      }

      try {
        const payloadJson = base64UrlDecode(payloadRaw);
        if (!isJsonObject(JSON.parse(payloadJson))) {
          return t('tool.jwtDecoder.payloadNotObject');
        }
      } catch {
        return t('tool.jwtDecoder.failedToDecodePayload');
      }

      return null;
    } catch (error) {
      return (error as Error).message || t('tool.jwtDecoder.failedToDecodeToken');
    }
  }, [state.token, t]);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.jwtDecoder.title')}
        description={t('tool.jwtDecoder.description')}
        onReset={resetState}
        onShare={handleShare}
      />

      <div className="flex flex-col gap-6">
        <EditorPanel
          title={t('tool.jwtDecoder.jwtToken')}
          titleTooltip={t('tool.jwtDecoder.jwtTokenTooltip')}
          value={state.token}
          onChange={(val) => updateState({ token: val })}
          placeholder={t('tool.jwtDecoder.tokenPlaceholder')}
          className="h-32"
          status={error ? 'error' : 'default'}
        />

        {/* Scrolls inside, so that a large token does not move the ad below */}
        <div className="h-96 overflow-y-auto lg:h-[max(20rem,40dvh)]">
          {error && <ErrorBanner message={error} />}

          {!state.token && (
            <EmptyState className="h-full">
              {t('tool.jwtDecoder.enterTokenToDecode')}
            </EmptyState>
          )}

          {decoded && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Header */}
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between">
                  <OptionLabel tooltip={t('tool.jwtDecoder.headerTooltip')}>
                    <h2 className="text-sm font-semibold">
                      {t('tool.jwtDecoder.header')}
                    </h2>
                  </OptionLabel>
                  <CopyButton value={JSON.stringify(decoded.header, null, 2)} />
                </div>
                <div className="rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <JsonView
                    key={`jwt-header-${isDark ? 'dark' : 'light'}`}
                    data={decoded.header}
                    shouldExpandNode={() => true}
                    style={jsonViewStyles}
                  />
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono break-all">
                  Raw: {decoded.raw.header}
                </div>
              </div>

              {/* Payload */}
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between">
                  <OptionLabel tooltip={t('tool.jwtDecoder.payloadTooltip')}>
                    <h2 className="text-sm font-semibold">
                      {t('tool.jwtDecoder.payload')}
                    </h2>
                  </OptionLabel>
                  <CopyButton value={JSON.stringify(decoded.payload, null, 2)} />
                </div>
                <div className="rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <JsonView
                    key={`jwt-payload-${isDark ? 'dark' : 'light'}`}
                    data={decoded.payload}
                    shouldExpandNode={() => true}
                    style={jsonViewStyles}
                  />
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono break-all">
                  Raw: {decoded.raw.payload}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />

      <div className="flex-1">
        {decoded && (
          <div className="flex flex-col gap-6">
            {/* Validation Status */}
            <ValidationStatus key={state.token} payload={decoded.payload} />

            {/* Signature Verification */}
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
                <OptionLabel tooltip={t('tool.jwtDecoder.signatureVerificationTooltip')}>
                  <h2 className="text-sm font-semibold">
                    {t('tool.jwtDecoder.signatureVerification')}
                  </h2>
                </OptionLabel>
                {signatureVerification.verified === true && (
                  <Badge tone="success">{t('tool.jwtDecoder.verified')}</Badge>
                )}
                {signatureVerification.verified === false && (
                  <Badge tone="danger">{t('tool.jwtDecoder.verificationFailed')}</Badge>
                )}
                {signatureVerification.verified === null && (
                  <Badge>{t('tool.jwtDecoder.notVerified')}</Badge>
                )}
              </div>
              <div className="space-y-3">
                <Field
                  label={t('tool.jwtDecoder.verificationKey')}
                  help={t('tool.jwtDecoder.verificationKeyTooltip')}
                >
                  <Textarea
                    value={state.verifyKey}
                    onChange={(e) => updateState({ verifyKey: e.target.value })}
                    placeholder={
                      decoded.header.alg?.toString().startsWith('HS')
                        ? t('tool.jwtDecoder.hmacKeyPlaceholder')
                        : /^(RS|PS|ES)/.test(String(decoded.header.alg))
                        ? t('tool.jwtDecoder.publicKeyPlaceholder')
                        : t('tool.jwtDecoder.enterVerificationKey')
                    }
                    className="font-mono"
                    rows={3}
                  />
                </Field>
                {signatureVerification.error && (
                  <div className="text-sm text-red-600 dark:text-red-400">
                    {t('common.error')}: {signatureVerification.error}
                  </div>
                )}
                {!state.verifyKey && (
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {t('tool.jwtDecoder.enterKeyToVerify')}
                  </div>
                )}
                {signatureVerification.verified === true && (
                  <div className="text-sm text-emerald-600 dark:text-emerald-400">
                    {t('tool.jwtDecoder.signatureIsValid')}
                  </div>
                )}
                {signatureVerification.verified === false && !signatureVerification.error && (
                  <div className="text-sm text-red-600 dark:text-red-400">
                    {t('tool.jwtDecoder.signatureVerificationFailed')}
                  </div>
                )}
              </div>
            </div>
            {/* Signature */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <OptionLabel tooltip={t('tool.jwtDecoder.signatureTooltip')}>
                  <h2 className="text-sm font-semibold">
                    {t('tool.jwtDecoder.signature')}
                  </h2>
                </OptionLabel>
                <CopyButton value={decoded.signature} />
              </div>
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-mono text-gray-900 dark:text-gray-100 break-all">
                  {decoded.signature}
                </div>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {t('tool.jwtDecoder.signatureNote')}
              </div>
            </div>
          </div>
        )}
      </div>
      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const jwtDecoderTool: ToolModule<JwtDecoderState> = {
  defaultState: DEFAULT_STATE,
  Component: JwtDecoderTool,
};
