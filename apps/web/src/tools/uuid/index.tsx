import { Copy, KeyRound } from 'lucide-react';

import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { OptionLabel } from '@/components/ui/OptionLabel';
/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { ShareModal } from '@/components/common/ShareModal';
import type { ToolDefinition } from '@/tools/types';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Tooltip } from '@/components/ui/Tooltip';
import { copyToClipboard } from '@/lib/clipboard';
import { useI18n } from '@/hooks/useI18nHooks';
import { useShareModal } from '@/hooks/useShareModal';
import { useToolState } from '@/hooks/useToolState';

// Detect Mac for keyboard shortcut display
const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);
const generateShortcut = isMac ? '⌘↵' : 'Ctrl+Enter';

interface UuidToolState {
  type: 'uuid-v4' | 'uuid-v7' | 'ulid';
  count: number;
  format: 'lowercase' | 'uppercase';
}

const DEFAULT_STATE: UuidToolState = {
  type: 'uuid-v4',
  count: 1,
  format: 'lowercase',
};

const randomBytes = (length: number): Uint8Array =>
  crypto.getRandomValues(new Uint8Array(length));

// Sets the version and variant bits (RFC 9562, sections 4.1 and 4.2)
const formatUuid = (bytes: Uint8Array, version: number): string => {
  bytes[6] = (version << 4) | (bytes[6] & 0x0f);
  bytes[8] = 0x80 | (bytes[8] & 0x3f);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
};

// UUID v4 generator (crypto.randomUUID exists only in secure contexts)
const generateUuidV4 = (): string =>
  crypto.randomUUID ? crypto.randomUUID() : formatUuid(randomBytes(16), 4);

// UUID v7 generator (timestamp-based, sortable)
// [timestamp (48 bits)][version (4 bits)][random (12 bits)][variant (2 bits)][random (62 bits)]
const generateUuidV7 = (): string => {
  const bytes = randomBytes(16);
  let timestamp = Date.now();
  for (let i = 5; i >= 0; i--) {
    bytes[i] = timestamp % 256;
    timestamp = Math.floor(timestamp / 256);
  }
  return formatUuid(bytes, 7);
};

// ULID generator: 10 characters of time (48 bits) and 16 of randomness (80 bits)
const CROCKFORD_BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const toBase32 = (value: bigint, length: number): string => {
  let text = '';
  for (let i = 0; i < length; i++) {
    text = CROCKFORD_BASE32[Number(value & 31n)] + text;
    value >>= 5n;
  }
  return text;
};
const generateUlid = (): string => {
  const random = randomBytes(10).reduce(
    (value, byte) => (value << 8n) | BigInt(byte),
    0n
  );
  return toBase32(BigInt(Date.now()), 10) + toBase32(random, 16);
};

/** New ids together with the options they were made with */
const createIds = (options: UuidToolState) => {
  const ids: string[] = [];
  for (let i = 0; i < options.count; i++) {
    let id: string;
    switch (options.type) {
      case 'uuid-v4':
        id = generateUuidV4();
        break;
      case 'uuid-v7':
        id = generateUuidV7();
        break;
      case 'ulid':
        id = generateUlid();
        break;
      default:
        id = generateUuidV4();
    }

    ids.push(
      options.format === 'uppercase' ? id.toUpperCase() : id.toLowerCase()
    );
  }
  return { ...options, ids };
};

const UuidTool: React.FC = () => {
  const { t } = useI18n();
  const {
    state,
    updateState,
    resetState,
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
  } = useToolState<UuidToolState>('uuid', DEFAULT_STATE, {
    shareStateFilter: ({ type, count, format }) => ({
      type,
      count,
      format,
    }),
  });

  const { handleShare, shareModalProps } = useShareModal({
    copyShareLink,
    shareViaWebShare,
    getShareStateInfo,
    toolName: t('tool.uuid.title'),
  });

  const { type, count, format } = state;
  const [generated, setGenerated] = React.useState(() =>
    createIds({ type, count, format })
  );
  const generatedIds = generated.ids;

  const generateIds = React.useCallback(() => {
    setGenerated(createIds({ type, count, format }));
  }, [type, count, format]);

  // The ids on the page always belong to the current options
  if (
    generated.type !== type ||
    generated.count !== count ||
    generated.format !== format
  ) {
    generateIds();
  }

  // Keyboard shortcut: Cmd+Enter (Mac) or Ctrl+Enter (Windows) to regenerate
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        generateIds();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [generateIds]);

  const handleCopy = async (id?: string) => {
    const textToCopy = id || generatedIds.join('\n');
    if (textToCopy) {
      await copyToClipboard(
        textToCopy,
        id ? t('tool.uuid.idCopied') : t('tool.uuid.allIdsCopied'),
        t('common.unableToCopy')
      );
    }
  };

  const outputText = generatedIds.join('\n');

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.uuid.title')}
        description={t('tool.uuid.description')}
        onReset={resetState}
        onShare={handleShare}
      />

      {/* Options Card */}
      <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 shadow-sm">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* Type Selection */}
          <div className="space-y-2">
            <OptionLabel tooltip={t('tool.uuid.typeTooltip')}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('tool.uuid.type')}
              </label>
            </OptionLabel>
            <select
              value={state.type}
              onChange={(e) =>
                updateState({
                  type: e.target.value as UuidToolState['type'],
                })
              }
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="uuid-v4">{t('tool.uuid.uuidV4')}</option>
              <option value="uuid-v7">{t('tool.uuid.uuidV7')}</option>
              <option value="ulid">{t('tool.uuid.ulid')}</option>
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {state.type === 'uuid-v4' && t('tool.uuid.uuidV4Desc')}
              {state.type === 'uuid-v7' && t('tool.uuid.uuidV7Desc')}
              {state.type === 'ulid' && t('tool.uuid.ulidDesc')}
            </p>
          </div>

          {/* Count Input */}
          <div className="space-y-2">
            <OptionLabel tooltip={t('tool.uuid.countTooltip')}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('tool.uuid.count')}
              </label>
            </OptionLabel>
            <input
              type="number"
              min={1}
              max={100}
              value={state.count}
              onChange={(e) => {
                const count = Math.max(
                  1,
                  Math.min(100, parseInt(e.target.value, 10) || 1)
                );
                updateState({ count });
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('tool.uuid.countHint')}
            </p>
          </div>

          {/* Format Selection */}
          <div className="space-y-2">
            <OptionLabel tooltip={t('tool.uuid.formatTooltip')}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('tool.uuid.format')}
              </label>
            </OptionLabel>
            <select
              value={state.format}
              onChange={(e) =>
                updateState({
                  format: e.target.value as 'lowercase' | 'uppercase',
                })
              }
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="lowercase">{t('tool.uuid.lowercase')}</option>
              <option value="uppercase">{t('tool.uuid.uppercase')}</option>
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('tool.uuid.formatHint')}
            </p>
          </div>
        </div>

        {/* Generate Button */}
        <div className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">
          <Tooltip content={generateShortcut}>
            <button
              onClick={generateIds}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shadow-sm"
            >
              {t('tool.uuid.regenerate')}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* AdSense - Before Generated IDs */}
      <GoogleAdsenseBlock />

      {/* Output */}
      <div className="flex-1 min-h-0">
        <div className="flex items-center justify-between mb-3">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t('tool.uuid.generatedIds')} ({generatedIds.length})
          </label>
          <button
            onClick={() => handleCopy()}
            disabled={!outputText}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-blue-200 dark:border-blue-800"
            title={t('tool.uuid.copyAll')}
          >
            <Copy className="w-4 h-4" />
            <span>{t('tool.uuid.copyAll')}</span>
          </button>
        </div>
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm overflow-hidden">
          {state.count === 1 ? (
            <div className="p-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-md">
                <code className="text-sm font-mono text-gray-900 dark:text-gray-100 break-all flex-1">
                  {generatedIds[0]}
                </code>
                <button
                  onClick={() => handleCopy(generatedIds[0])}
                  className="ml-3 p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-md transition-colors flex-shrink-0"
                  title={t('common.copy')}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="max-h-[400px] overflow-auto divide-y divide-gray-200 dark:divide-gray-700">
              {generatedIds.map((id, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="text-xs font-medium text-gray-400 dark:text-gray-500 w-6 text-right flex-shrink-0">
                      {index + 1}
                    </span>
                    <code className="text-sm font-mono text-gray-900 dark:text-gray-100 break-all">
                      {id}
                    </code>
                  </div>
                  <button
                    onClick={() => handleCopy(id)}
                    className="ml-3 p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-md transition-colors flex-shrink-0"
                    title={t('common.copy')}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <ShareModal {...shareModalProps} />
    </div>
  );
};

export const uuidTool: ToolDefinition<UuidToolState> = {
  id: 'uuid',
  title: 'UUID Generator',
  description: 'Generate UUID v4, UUID v7, and ULID identifiers',
  path: '/uuid',
  icon: KeyRound,
  keywords: [
    'uuid',
    'ulid',
    'uuid generator',
    'uuid v4',
    'uuid v7',
    'ulid generator',
    'unique identifier',
    'guid',
    'random id',
    'timestamp id',
  ],
  category: 'Generators',
  defaultState: DEFAULT_STATE,
  Component: UuidTool,
};
