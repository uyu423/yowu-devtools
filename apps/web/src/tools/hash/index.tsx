/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import type { ToolDefinition } from '@/tools/types';
import { Hash, Copy, File, KeyRound, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { OptionLabel } from '@/components/ui/OptionLabel';
import { useToolState } from '@/hooks/useToolState';
import { useShareModal } from '@/hooks/useShareModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useTitle } from '@/hooks/useTitle';
import { useI18n } from '@/hooks/useI18nHooks';
import { copyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { cn } from '@/lib/utils';
import {
  calculateDigest,
  digestBytes,
  encodeDigest,
  type DigestEncoding,
  type HashAlgorithm,
} from '@/lib/hash';

interface HashToolState {
  mode: 'hash' | 'hmac'; // Hash or HMAC mode
  inputType: 'text' | 'file'; // Text or File input
  text?: string; // Text input
  // file은 공유/저장 대신 "마지막 파일명" 정도만 표시(실데이터 저장 금지)
  lastFileName?: string; // Last loaded file name (for display only)
  algorithm: HashAlgorithm; // Supported algorithms
  outputEncoding: DigestEncoding; // Output encoding format
  hmacKeyText?: string; // HMAC key (default: not saved/shared)
  hmacKeyEncoding?: 'raw' | 'hex' | 'base64'; // Key encoding format
  saveHmacKey?: boolean; // Whether to save HMAC key in share links (default: false)
  expectedMac?: string; // Expected MAC for verification
}

const DEFAULT_STATE: HashToolState = {
  mode: 'hash',
  inputType: 'text',
  text: '',
  algorithm: 'SHA-256',
  outputEncoding: 'hex',
  hmacKeyEncoding: 'raw',
  saveHmacKey: false,
};

const MAX_FILE_SIZE_MB = 100;

// Text up to this length is hashed while rendering, which takes a few
// milliseconds at most, so its digest is never out of date
const MAX_SYNC_TEXT_LENGTH = 64 * 1024;

interface DigestRequest {
  source: string | File;
  algorithm: HashAlgorithm;
  key?: Uint8Array;
}

type DigestOutcome = { digest: Uint8Array } | { error: unknown };

const digestShortText = ({ source, ...options }: DigestRequest): DigestOutcome => {
  try {
    const bytes = new TextEncoder().encode(source as string);
    return { digest: digestBytes(bytes, options) };
  } catch (error) {
    return { error };
  }
};

const hexToBytes = (hex: string): Uint8Array => {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
};

// Decode the HMAC key; the error is an i18n key
const decodeHmacKey = (
  key: string,
  encoding: HashToolState['hmacKeyEncoding']
): { bytes?: Uint8Array; error?: string } => {
  if (encoding === 'hex') {
    const hex = key.trim();
    if (!/^[0-9a-f]*$/i.test(hex)) return { error: 'tool.hash.invalidHexKey' };
    if (hex.length % 2 !== 0) return { error: 'tool.hash.oddHexKey' };
    return { bytes: hexToBytes(hex) };
  }
  if (encoding === 'base64') {
    try {
      return { bytes: Uint8Array.from(atob(key), (char) => char.charCodeAt(0)) };
    } catch {
      return { error: 'tool.hash.invalidBase64Key' };
    }
  }
  return { bytes: new TextEncoder().encode(key) };
};

const HashTool: React.FC = () => {
  const { t } = useI18n();
  useTitle(t('tool.hash.title'));
  
  // HMAC 키는 기본적으로 공유 링크에 포함하지 않음
  const { state, updateState, resetState, copyShareLink, shareViaWebShare, getShareStateInfo } = useToolState<HashToolState>(
    'hash',
    DEFAULT_STATE,
    {
      shareStateFilter: ({ mode, inputType, text, lastFileName, algorithm, outputEncoding, hmacKeyText, hmacKeyEncoding, saveHmacKey }) => {
        const filtered: Partial<HashToolState> = {
          mode,
          inputType,
          algorithm,
          outputEncoding,
          hmacKeyEncoding,
        };
        
        // Text input만 공유 (파일 내용은 공유하지 않음)
        if (inputType === 'text' && text) {
          filtered.text = text;
        }
        
        // 파일명만 공유 (실제 파일 내용은 공유하지 않음)
        if (inputType === 'file' && lastFileName) {
          filtered.lastFileName = lastFileName;
        }
        
        // HMAC 키는 saveHmacKey가 true일 때만 공유
        if (saveHmacKey && hmacKeyText) {
          filtered.hmacKeyText = hmacKeyText;
          filtered.saveHmacKey = true;
        }
        
        // Expected MAC은 공유하지 않음 (검증용)
        
        return filtered as HashToolState;
      },
    }
  );

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.hash.title'),
  });

  const text = state.text || '';
  const hmacKeyText = state.hmacKeyText || '';
  const isTextSettled = useDebouncedValue(text, 300) === text;
  const isKeySettled = useDebouncedValue(hmacKeyText, 300) === hmacKeyText;

  // Outcome of the last asynchronous calculation and the request it answers
  const [finished, setFinished] = React.useState<{ request: DigestRequest; outcome: DigestOutcome } | null>(null);
  const [currentFile, setCurrentFile] = React.useState<File | null>(null);
  const [fileMetadata, setFileMetadata] = React.useState<{ name: string; size: number; lastModified: number } | null>(null);

  // Generate random HMAC key
  const generateRandomKey = React.useCallback(async () => {
    // Unlike crypto.subtle, this also exists on pages without HTTPS
    if (typeof window.crypto?.getRandomValues !== 'function') {
      toast.error(t('tool.hash.webCryptoNotSupported'));
      return;
    }

    try {
      // Generate 32 random bytes (256 bits) for HMAC key
      const randomBytes = new Uint8Array(32);
      crypto.getRandomValues(randomBytes);
      
      // Convert to hex string
      const hexKey = encodeDigest(randomBytes, 'hex');
      updateState({ hmacKeyText: hexKey, hmacKeyEncoding: 'hex' });
      toast.success(t('tool.hash.randomKeyGenerated'));
    } catch {
      toast.error(t('tool.hash.failedToGenerateKey'));
    }
  }, [updateState, t]);

  // A blank hex or Base64 key has no bytes, but a space is a valid text key
  const isKeyMissing = (key: string) =>
    !(state.hmacKeyEncoding === 'hex' || state.hmacKeyEncoding === 'base64'
      ? key.trim()
      : key);
  const showKeyHint = isKeyMissing(hmacKeyText);

  const source = state.inputType === 'file' ? currentFile : text;
  // Never pass off the plain hash as an HMAC
  const hasInput = !!source && !(state.mode === 'hmac' && showKeyHint);

  const { bytes: key, error: keyError } = React.useMemo(
    () =>
      state.mode === 'hmac'
        ? decodeHmacKey(hmacKeyText, state.hmacKeyEncoding)
        : {},
    [state.mode, hmacKeyText, state.hmacKeyEncoding]
  );

  // A new object for every change of the input or the settings: an outcome is
  // only shown if it belongs to this very request
  const request = React.useMemo<DigestRequest | null>(
    () =>
      source && hasInput && !keyError
        ? { source, algorithm: state.algorithm, key }
        : null,
    [source, hasInput, keyError, state.algorithm, key]
  );
  const isShortText =
    typeof source === 'string' && source.length <= MAX_SYNC_TEXT_LENGTH;
  const shortTextOutcome = React.useMemo(
    () => (request && isShortText ? digestShortText(request) : null),
    [request, isShortText]
  );

  // Hash files and long text; a newer request aborts the previous calculation
  const isSettled = isTextSettled && isKeySettled;
  React.useEffect(() => {
    if (!request || isShortText || !isSettled) return;

    const controller = new AbortController();
    const { signal } = controller;
    const finish = (outcome: DigestOutcome) => {
      if (!signal.aborted) setFinished({ request, outcome });
    };

    const { source, ...options } = request;
    calculateDigest(
      typeof source === 'string' ? new TextEncoder().encode(source) : source,
      { ...options, signal }
    ).then(
      (digest) => finish({ digest }),
      (error) => finish({ error })
    );
    return () => controller.abort();
  }, [request, isShortText, isSettled]);

  const outcome =
    shortTextOutcome ??
    (request && finished?.request === request ? finished.outcome : null);
  const hashResult =
    outcome && 'digest' in outcome
      ? encodeDigest(outcome.digest, state.outputEncoding)
      : '';

  let error: string | null = null;
  if (hasInput && keyError) {
    // A key is often invalid for a moment while it is typed
    if (isKeySettled) error = t(keyError);
  } else if (outcome && 'error' in outcome) {
    const fallback =
      state.inputType === 'text'
        ? 'tool.hash.failedToCalculateHash'
        : 'tool.hash.failedToCalculateFileHash';
    error = outcome.error instanceof Error ? outcome.error.message : t(fallback);
  }
  const isCalculating = hasInput && !outcome && !error;

  // Handle file selection
  const handleFileSelect = React.useCallback((file: File) => {
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      toast.error(t('common.fileTooLarge').replace('{size}', String(MAX_FILE_SIZE_MB)));
      return;
    }
    setCurrentFile(file);
    setFileMetadata({
      name: file.name,
      size: file.size,
      lastModified: file.lastModified,
    });
    updateState({ lastFileName: file.name });
  }, [updateState, t]);

  // Verify MAC
  let verificationResult: 'match' | 'mismatch' | null = null;
  if (state.expectedMac && hashResult) {
    // Only hex digits mean the same in both cases
    const normalize = (mac: string) =>
      state.outputEncoding === 'hex' ? mac.toLowerCase() : mac;

    verificationResult =
      normalize(state.expectedMac.trim()) === normalize(hashResult) ? 'match' : 'mismatch';
  }

  const handleCopy = async () => {
    if (hashResult) {
      await copyToClipboard(hashResult, t('common.copiedToClipboard'), t('common.unableToCopy'));
    }
  };

  const handleReset = () => {
    resetState();
    setCurrentFile(null);
    setFileMetadata(null);
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.hash.title')}
        description={t('tool.hash.description')}
        onReset={handleReset}
        onShare={() => {
          if (state.inputType === 'file') {
            toast.error(t('tool.hash.fileSharingNotSupported'));
            return;
          }
          handleShare();
        }}
      />

      {error && <ErrorBanner message={error} className="mb-4" />}

      {/* Mode Selection */}
      <div className="mb-4">
        <OptionLabel tooltip={t('tool.hash.modeTooltip')}>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('tool.hash.mode')}
          </label>
        </OptionLabel>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => updateState({ mode: 'hash' })}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-md transition-colors',
              state.mode === 'hash'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            )}
          >
            <Hash className="w-4 h-4 inline mr-2" />
            Hash
          </button>
          <button
            type="button"
            onClick={() => updateState({ mode: 'hmac' })}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-md transition-colors',
              state.mode === 'hmac'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            )}
          >
            <KeyRound className="w-4 h-4 inline mr-2" />
            HMAC
          </button>
        </div>
      </div>

      {/* Input Type Selection */}
      <div className="mb-4">
        <OptionLabel tooltip={t('tool.hash.inputTypeTooltip')}>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('tool.hash.inputType')}
          </label>
        </OptionLabel>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              updateState({ inputType: 'text' });
              setCurrentFile(null);
              setFileMetadata(null);
            }}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-md transition-colors',
              state.inputType === 'text'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            )}
          >
            {t('tool.hash.text')}
          </button>
          <button
            type="button"
            onClick={() => updateState({ inputType: 'file' })}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-md transition-colors',
              state.inputType === 'file'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            )}
          >
            <File className="w-4 h-4 inline mr-2" />
            {t('tool.hash.file')}
          </button>
        </div>
      </div>

      {/* Input Section */}
      {state.inputType === 'text' ? (
        <div className="mb-4">
          <EditorPanel
            value={state.text || ''}
            onChange={(value) => updateState({ text: value })}
            placeholder={t('tool.hash.enterTextPlaceholder')}
            mode="text"
            readOnly={false}
          />
        </div>
      ) : (
        <div className="mb-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const file = e.dataTransfer.files[0];
              if (file) {
                handleFileSelect(file);
              }
            }}
            className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center cursor-pointer hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
          >
            <input
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleFileSelect(file);
                }
              }}
              className="hidden"
              id="hash-file-input"
            />
            <label
              htmlFor="hash-file-input"
              className="cursor-pointer"
            >
              <File className="w-8 h-8 mx-auto mb-2 text-gray-400 dark:text-gray-500" />
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t('tool.hash.dropFileHere')}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {t('tool.hash.maxFileSize')}
              </div>
            </label>
          </div>
          {fileMetadata && (
            <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
              <div className="text-sm text-gray-700 dark:text-gray-300">
                <div><strong>{t('tool.hash.fileName')}:</strong> {fileMetadata.name}</div>
                <div><strong>{t('tool.hash.fileSize')}:</strong> {(fileMetadata.size / 1024).toFixed(2)} KB</div>
                <div><strong>{t('tool.hash.modified')}:</strong> {new Date(fileMetadata.lastModified).toLocaleString()}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Options */}
      <div className="mb-4 space-y-4">
        {/* Algorithm */}
        <div>
          <OptionLabel tooltip={t('tool.hash.algorithmTooltip')}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('tool.hash.algorithm')}
            </label>
          </OptionLabel>
          <select
            value={state.algorithm}
            onChange={(e) =>
              updateState({
                algorithm: e.target.value as HashAlgorithm,
              })
            }
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="MD5">MD5</option>
            <option value="SHA-1">SHA-1</option>
            <option value="SHA-256">SHA-256</option>
            <option value="SHA-512">SHA-512</option>
          </select>
        </div>

        {/* Output Encoding */}
        <div>
          <OptionLabel tooltip={t('tool.hash.outputEncodingTooltip')}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('tool.hash.outputEncoding')}
            </label>
          </OptionLabel>
          <select
            value={state.outputEncoding}
            onChange={(e) =>
              updateState({
                outputEncoding: e.target.value as DigestEncoding,
              })
            }
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="hex">Hex</option>
            <option value="base64">Base64</option>
            <option value="base64url">Base64URL</option>
          </select>
        </div>

        {/* HMAC Options */}
        {state.mode === 'hmac' && (
          <div className="space-y-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-md">
            <div>
              <div className="flex items-center justify-between mb-2">
                <OptionLabel tooltip={t('tool.hash.keyEncodingTooltip')}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('tool.hash.keyEncoding')}
                  </label>
                </OptionLabel>
                <button
                  type="button"
                  onClick={generateRandomKey}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                  title={t('tool.hash.generateRandomKey')}
                >
                  <RefreshCw className="w-3 h-3" />
                  {t('tool.hash.generateRandom')}
                </button>
              </div>
              <select
                value={state.hmacKeyEncoding || 'raw'}
                onChange={(e) =>
                  updateState({
                    hmacKeyEncoding: e.target.value as 'raw' | 'hex' | 'base64',
                  })
                }
                className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="raw">{t('tool.hash.rawTextUtf8')}</option>
                <option value="hex">Hex</option>
                <option value="base64">Base64</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t('tool.hash.hmacKey')}
              </label>
              <input
                type="text"
                value={state.hmacKeyText || ''}
                onChange={(e) => updateState({ hmacKeyText: e.target.value })}
                placeholder={t('tool.hash.enterHmacKeyPlaceholder')}
                aria-describedby={showKeyHint ? 'hash-hmac-key-hint' : undefined}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {showKeyHint && (
                <p id="hash-hmac-key-hint" className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                  {t('tool.hash.hmacKeyRequired')}
                </p>
              )}
            </div>
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.saveHmacKey || false}
                  onChange={(e) => updateState({ saveHmacKey: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {t('tool.hash.saveKeyInShareLinks')}
                </span>
              </label>
              {state.saveHmacKey && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {t('tool.hash.saveKeyWarning')}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* AdSense - Before Hash Result */}
      <GoogleAdsenseBlock />

      {/* Output */}
      <div className="mb-4 flex-1 min-h-0">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {t('tool.hash.hashResult')} {isCalculating && <span className="text-gray-500 font-normal">({t('tool.hash.calculating')})</span>}
          </label>
          <button
            onClick={handleCopy}
            disabled={!hashResult || isCalculating}
            className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={t('common.copy')}
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 min-h-0">
          <EditorPanel
            value={hashResult || (isCalculating ? t('tool.hash.calculating') : '')}
            onChange={() => {}} // Read-only
            placeholder={t('tool.hash.resultPlaceholder')}
            mode="text"
            readOnly={true}
          />
        </div>
        
        {/* Security Note */}
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            <strong className="text-gray-700 dark:text-gray-300">{t('tool.hash.note')}:</strong> {t('tool.hash.securityNote')}
          </p>
          {(state.algorithm === 'MD5' || state.algorithm === 'SHA-1') && (
            <p className="mt-2 text-xs text-yellow-600 dark:text-yellow-400">
              <strong>{t('tool.hash.securityWarning')}:</strong> {t('tool.hash.algorithmWarning').replace('{algorithm}', state.algorithm)}
            </p>
          )}
        </div>
      </div>

      {/* HMAC Verification Section */}
      {state.mode === 'hmac' && (
        <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-md">
          <OptionLabel tooltip={t('tool.hash.verificationTooltip')}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t('tool.hash.verification')}
            </label>
          </OptionLabel>
          <div className="space-y-2">
            <input
              type="text"
              value={state.expectedMac || ''}
              onChange={(e) => updateState({ expectedMac: e.target.value })}
              placeholder={t('tool.hash.enterExpectedMacPlaceholder')}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {verificationResult === 'match' && (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-medium">{t('tool.hash.verificationSuccess')}</span>
              </div>
            )}
            {verificationResult === 'mismatch' && (
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <XCircle className="w-4 h-4" />
                <span className="text-sm font-medium">{t('tool.hash.verificationFailed')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const hashTool: ToolDefinition<HashToolState> = {
  id: 'hash',
  title: 'Hash Generator',
  description: 'Calculate hash values and HMAC signatures',
  path: '/hash',
  icon: Hash,
  keywords: [
    'hash',
    'checksum',
    'sha256',
    'sha512',
    'hmac',
    'cryptographic hash',
    'digest',
    'fingerprint',
    'file hash',
  ],
  category: 'Converters',
  defaultState: DEFAULT_STATE,
  Component: HashTool,
};
