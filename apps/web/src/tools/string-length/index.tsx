/* eslint-disable react-refresh/only-export-components */
import React, { useMemo, useRef, useCallback, useState } from 'react';
import type { ToolModule } from '@/tools/types';
import { Upload, Globe, RefreshCw } from 'lucide-react';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Notice } from '@/components/common/Notice';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { toast } from 'sonner';

interface StringLengthToolState {
  input: string;
}

const DEFAULT_STATE: StringLengthToolState = {
  input: "Hello Yowu's DevTools",
};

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
  t: (key: string) => string;
}

const UrlLoadModal: React.FC<UrlLoadModalProps> = ({
  onClose,
  onLoad,
  isLoading,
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
    if (e.key === 'Enter' && !isLoading && validation.isValid && url.trim()) {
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
            placeholder="https://example.com/file.txt"
            readOnly={isLoading}
          />
        </Field>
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

  const debouncedInput = useDebouncedValue(state.input, 100);

  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const input = debouncedInput;
    return {
      characters: getCharCount(input),
      charactersNoSpaces: getCharCountWithoutSpaces(input),
      words: getWordCount(input),
      lines: getLineCount(input),
      bytes: getByteLength(input),
    };
  }, [debouncedInput]);

  // 파일 업로드 핸들러
  const handleFileUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      // 파일 크기 제한 (10MB)
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error(t('common.fileTooLarge').replace('{size}', '10'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        updateState({ input: text });
        toast.success(t('common.fileLoadedSuccess').replace('{name}', file.name));
      };
      reader.onerror = () => {
        toast.error(t('common.fileReadFailed'));
      };
      reader.readAsText(file);

      // 같은 파일 재선택 허용을 위해 input 초기화
      event.target.value = '';
    },
    [updateState, t]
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
          t={t}
        />
      )}

      <div className="flex-1 flex flex-col gap-6">
        {/* Action Bar */}
        <ActionBar className="gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".txt,.md,.json,.xml,.csv,.log,.html,.css,.js,.ts,.yaml,.yml"
            className="hidden"
          />
          <Button icon={Upload} onClick={() => fileInputRef.current?.click()}>
            {t('tool.stringLength.uploadFile')}
          </Button>
          <Button icon={Globe} onClick={() => setIsUrlModalOpen(true)}>
            {t('tool.stringLength.loadFromUrl')}
          </Button>
          <Button icon={RefreshCw} onClick={handleLoadSample}>
            {t('tool.stringLength.loadSample')}
          </Button>
        </ActionBar>

        {urlError && (
          <ErrorBanner
            message={t('tool.stringLength.urlLoadFailed')}
            details={urlError}
          />
        )}

        {/* Input Panel */}
        <EditorPanel
          title={t('common.input')}
          value={state.input}
          onChange={(val) => updateState({ input: val })}
          placeholder={t('tool.stringLength.inputPlaceholder')}
          resizable
          minHeight={120}
          maxHeight={600}
          heightStorageKey="string-length:ui:input-height"
        />

        {/* AdSense - Before Statistics */}
        <GoogleAdsenseBlock />

        {/* Statistics Panel */}
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-xs">
          <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
            {t('tool.stringLength.statistics')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatCard
              label={t('tool.stringLength.characters')}
              value={stats.characters}
            />
            <StatCard
              label={t('tool.stringLength.charactersNoSpaces')}
              value={stats.charactersNoSpaces}
            />
            <StatCard
              label={t('tool.stringLength.words')}
              value={stats.words}
            />
            <StatCard
              label={t('tool.stringLength.lines')}
              value={stats.lines}
            />
            <StatCard
              label={t('tool.stringLength.bytes')}
              value={stats.bytes}
              suffix="B"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// 통계 카드 컴포넌트
interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, suffix }) => (
  <div className="flex flex-col items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-900/50">
    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
      {value.toLocaleString()}{suffix && <span className="text-sm ml-0.5">{suffix}</span>}
    </span>
    <span className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">
      {label}
    </span>
  </div>
);

export const stringLengthTool: ToolModule<StringLengthToolState> = {
  defaultState: DEFAULT_STATE,
  Component: StringLengthTool,
};
