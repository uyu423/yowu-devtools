import { useCallback, useMemo, useState } from 'react';
import { Globe, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ToolHeader } from '@/components/common/ToolHeader';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ActionBar } from '@/components/common/ActionBar';
import { Panel } from '@/components/common/Panel';
import { ShareModal } from '@/components/common/ShareModal';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { Button } from '@/components/ui/Button';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useI18n } from '@/hooks/useI18nHooks';
import { useToolSetup } from '@/hooks/useToolSetup';
import { formatNumber } from '@/lib/format';
import { UrlLoadModal } from './components/UrlLoadModal';
import { countText } from './count';
import { DEFAULT_STATE, type StringLengthToolState } from './state';

const ACCEPTED_FILES =
  '.txt,.md,.json,.xml,.csv,.log,.html,.css,.js,.ts,.yaml,.yml';

export function StringLengthTool() {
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

  const stats = useMemo(() => countText(debouncedInput), [debouncedInput]);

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

      {isUrlModalOpen && (
        <UrlLoadModal
          onClose={() => setIsUrlModalOpen(false)}
          onLoad={handleLoadFromUrl}
          isLoading={isLoadingUrl}
          loadError={urlError}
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
}
