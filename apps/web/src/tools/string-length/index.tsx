 
import React, { useMemo, useRef, useCallback, useState } from 'react';
import type { ToolModule } from '@/tools/types';
import { Globe, RefreshCw } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Notice } from '@/components/common/Notice';
import { Panel } from '@/components/common/Panel';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/hooks/useI18nHooks';
import { useToolSetup } from '@/hooks/useToolSetup';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { formatNumber } from '@/lib/format';
import { toast } from 'sonner';

interface StringLengthToolState {
  input: string;
}

const DEFAULT_STATE: StringLengthToolState = {
  input: "Hello Yowu's DevTools",
};

const ACCEPTED_FILES =
  '.txt,.md,.json,.xml,.csv,.log,.html,.css,.js,.ts,.yaml,.yml';

// UTF-8 바이트 수 계산
function getByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

// 단어 수 계산 (공백으로 구분, 연속 공백 무시)
function getWordCount(str: string): number {
  const trimmed = str.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

// 줄 수 계산
function getLineCount(str: string): number {
  if (!str) return 0;
  return str.split(/\r\n|\r|\n/).length;
}

// 화면에 보이는 문자 수 (이모지, 결합 문자는 1개)
// Only runs with non-ASCII text, plus the character before them that a mark
// may attach to, need the slower segmentation.
function getCharCount(str: string): number {
  const segmenter = Intl.Segmenter && new Intl.Segmenter();
  let count = str.length;
  for (const [run] of str.matchAll(/[^\r\n]?[^\0-\x7f]+/g)) {
    const characters = segmenter ? segmenter.segment(run) : run;
    count -= run.length;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const _ of characters) count++;
  }
  return count;
}

// 공백 제외 문자 수
function getCharCountWithoutSpaces(str: string): number {
  return getCharCount(str.replace(/\s/g, ''));
}

// URL 유효성 검사 함수
function validateUrl(url: string): { isValid: boolean; error?: string } {
  if (!url.trim()) {
    return { isValid: false, error: 'urlEmpty' };
  }

  try {
    const parsed = new URL(url);
    // HTTP/HTTPS만 허용
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { isValid: false, error: 'urlProtocolInvalid' };
    }
    return { isValid: true };
  } catch {
    return { isValid: false, error: 'urlInvalid' };
  }
}

// URL 로드 모달 컴포넌트. 열려 있는 동안만 마운트하므로 항상 빈 입력으로 시작한다.
interface UrlLoadModalProps {
  onClose: () => void;
  onLoad: (url: string) => Promise<void>;
  isLoading: boolean;
  /** Why the last attempt failed */
  loadError: string | null;
  t: (key: string) => string;
}

const UrlLoadModal: React.FC<UrlLoadModalProps> = ({
  onClose,
  onLoad,
  isLoading,
  loadError,
  t,
}) => {
  const [url, setUrl] = useState('');
  const [validation, setValidation] = useState<{ isValid: boolean; error?: string }>({ isValid: true });
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    // 입력 중에는 빈 값이 아닐 때만 유효성 검사
    if (value.trim()) {
      setValidation(validateUrl(value));
    } else {
      setValidation({ isValid: true });
    }
  };

  const handleSubmit = async () => {
    const result = validateUrl(url);
    setValidation(result);

    if (result.isValid) {
      await onLoad(url);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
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
};

const StringLengthTool: React.FC = () => {
  const {
    state,
    updateState,
    resetState,
    t,
    handleShare,
    shareModalProps,
  } = useToolSetup<StringLengthToolState>('string-length', 'stringLength', DEFAULT_STATE);
  const { locale } = useI18n();

  const debouncedInput = useDebouncedValue(state.input, 100);

  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const stats = useMemo(
    () =>
      [
        ['characters', getCharCount(debouncedInput)],
        ['charactersNoSpaces', getCharCountWithoutSpaces(debouncedInput)],
        ['words', getWordCount(debouncedInput)],
        ['lines', getLineCount(debouncedInput)],
        ['bytes', getByteLength(debouncedInput)],
      ] as const,
    [debouncedInput]
  );

  // URL에서 텍스트 로드 (모달에서 호출)
  const handleLoadFromUrl = useCallback(async (url: string) => {
    setIsLoadingUrl(true);
    setUrlError(null);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const text = await response.text();
      updateState({ input: text });
      toast.success(t('tool.stringLength.urlLoadedSuccess'));
      setIsUrlModalOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setUrlError(message);
      toast.error(t('tool.stringLength.urlLoadFailed'));
    } finally {
      setIsLoadingUrl(false);
    }
  }, [updateState, t]);

  // 샘플 데이터 로드
  const handleLoadSample = useCallback(() => {
    updateState({ input: DEFAULT_STATE.input });
    toast.success(t('tool.stringLength.sampleLoaded'));
  }, [updateState, t]);

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-5xl mx-auto">
      <ToolHeader
        title={t('tool.stringLength.title')}
        description={t('tool.stringLength.description')}
        onReset={resetState}
        onShare={handleShare}
      />
      <ShareModal {...shareModalProps} />

      {/* URL Load Modal */}
      {isUrlModalOpen && (
        <UrlLoadModal
          onClose={() => setIsUrlModalOpen(false)}
          onLoad={handleLoadFromUrl}
          isLoading={isLoadingUrl}
          loadError={urlError}
          t={t}
        />
      )}

      <div className="flex flex-col gap-4">
        <EditorPanel
          title={t('common.input')}
          value={state.input}
          onChange={(input) => updateState({ input })}
          file={{
            accept: ACCEPTED_FILES,
            onLoad: (input) => updateState({ input }),
          }}
          placeholder={t('tool.stringLength.inputPlaceholder')}
          resizable
          minHeight={120}
          maxHeight={600}
          heightStorageKey="string-length:ui:input-height"
        />

        <ActionBar className="gap-2">
          <Button
            icon={Globe}
            onClick={() => {
              setUrlError(null);
              setIsUrlModalOpen(true);
            }}
          >
            {t('tool.stringLength.loadFromUrl')}
          </Button>
          <Button icon={RefreshCw} onClick={handleLoadSample}>
            {t('tool.stringLength.loadSample')}
          </Button>
        </ActionBar>

        <Panel
          title={t('tool.stringLength.statistics')}
          contentClassName="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          {stats.map(([key, value]) => (
            <div key={key} className="min-w-0">
              <p className="text-xl font-semibold tabular-nums">
                {formatNumber(value, locale)}
                {key === 'bytes' && <span className="ml-0.5 text-sm">B</span>}
              </p>
              <p className="text-muted">{t(`tool.stringLength.${key}`)}</p>
            </div>
          ))}
        </Panel>
      </div>

      <GoogleAdsenseBlock />
    </div>
  );
};

export const stringLengthTool: ToolModule<StringLengthToolState> = {
  defaultState: DEFAULT_STATE,
  Component: StringLengthTool,
};
