import { useMemo } from 'react';
import { toast } from 'sonner';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GoogleAdsenseBlock } from '@/components/common/GoogleAdsenseBlock';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToolSetup } from '@/hooks/useToolSetup';
import { FlagOptions } from './components/FlagOptions';
import { MatchPanel } from './components/MatchPanel';
import { PatternFeatures } from './components/PatternFeatures';
import { PresetSelector } from './components/PresetSelector';
import { ReplacementSection } from './components/ReplacementSection';
import { SearchFailure } from './components/SearchFailure';
import { buildHighlights } from './highlights';
import type { RegexPreset } from './regex-presets';
import { TIME_LIMIT_MS } from './searchClient';
import {
  DEFAULT_STATE,
  getSharedState,
  toSearchRequest,
  type RegexToolState,
} from './state';
import { useRegexSearch } from './useRegexSearch';

const SETUP_OPTIONS = { shareStateFilter: getSharedState };

export function RegexTool() {
  const { state, updateState, resetState, t, handleShare, shareModalProps } =
    useToolSetup<RegexToolState>('regex', 'regex', DEFAULT_STATE, SETUP_OPTIONS);
  const {
    pattern,
    flags,
    text,
    replacementEnabled,
    replacement,
    replaceMode,
    selectedMatchIndex,
  } = state;

  // Its identity starts a search: selecting a match must not
  const request = useMemo(
    () =>
      toSearchRequest({
        pattern,
        flags,
        text,
        replacementEnabled,
        replacement,
        replaceMode,
      }),
    [pattern, flags, text, replacementEnabled, replacement, replaceMode]
  );
  const {
    supportedFlags,
    outcome,
    isPending,
    isRetrying,
    found,
    features,
    retry,
  } = useRegexSearch(request);

  // Most searches end sooner: a text that appears for a moment only distracts
  const hasWaited = useDebouncedValue(isPending, 500);
  const isProcessing = isPending && hasWaited;

  // Positions of an older search could mark the wrong characters
  const currentMatches = isPending ? undefined : found?.matches;
  // The editor builds its decorations again for a new list
  const highlights = useMemo(
    () => buildHighlights(currentMatches ?? [], selectedMatchIndex),
    [currentMatches, selectedMatchIndex]
  );

  const applyPreset = (preset: RegexPreset) => {
    updateState({
      pattern: preset.pattern,
      flags: { ...flags, ...preset.flags },
      ...(preset.exampleText && { text: preset.exampleText }),
    });
    toast.success(t('tool.regex.presetApplied').replace('{name}', preset.name));
  };

  return (
    <div className="flex flex-col min-h-full p-4 md:p-6 max-w-[90rem] mx-auto">
      <ToolHeader
        title={t('tool.regex.title')}
        description={t('tool.regex.description')}
        onReset={resetState}
        onShare={handleShare}
      />

      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex items-end gap-2">
            <Field label={t('tool.regex.pattern')} className="flex-1">
              <Input
                value={pattern}
                onChange={(e) => updateState({ pattern: e.target.value })}
                aria-invalid={outcome?.kind === 'invalid' || undefined}
                placeholder={t('tool.regex.patternPlaceholder')}
                isCode
                className="font-mono"
              />
            </Field>
            <PresetSelector onSelect={applyPreset} />
          </div>

          <FlagOptions
            value={flags}
            onChange={(changed) => updateState({ flags: changed })}
            supportedFlags={supportedFlags}
          />

          <EditorPanel
            title={t('tool.regex.testText')}
            value={text}
            onChange={(value) => updateState({ text: value })}
            placeholder={t('tool.regex.testTextPlaceholder')}
            highlights={highlights}
            resizable
            minHeight={150}
            maxHeight={600}
            heightStorageKey="regex:ui:test-text-height"
          />

          <ReplacementSection
            state={state}
            onChange={updateState}
            result={found?.replaced ?? ''}
            isResultTooLong={!isPending && !!found?.isResultTooLong}
            isCurrent={!isPending}
            isProcessing={isProcessing}
          />
        </div>

        {/* Right column: Match Results. As high as the left column (contain-size), so
            that many matches scroll inside and do not move the ad below. */}
        <div className="flex h-64 shrink-0 flex-col gap-3 lg:h-auto lg:w-72 lg:contain-size xl:w-96">
          {outcome && outcome.kind !== 'found' && outcome.kind !== 'invalid' ? (
            <SearchFailure
              kind={outcome.kind}
              isRetrying={isRetrying}
              onRetry={retry}
            />
          ) : (
            <>
              {outcome?.kind === 'invalid' && (
                <ErrorBanner
                  message={outcome.message}
                  className="max-h-1/2 shrink-0 overflow-y-auto"
                />
              )}
              <MatchPanel
                matches={found?.matches ?? []}
                text={found?.text ?? ''}
                isOutdated={isPending}
                isProcessing={isProcessing}
                selectedIndex={selectedMatchIndex}
                onSelect={(index) => updateState({ selectedMatchIndex: index })}
              />
            </>
          )}
        </div>
      </div>

      <GoogleAdsenseBlock />

      <div className="flex flex-col gap-4">
        <PatternFeatures groups={features} />
        <p className="max-w-prose text-xs text-muted">
          <strong className="font-semibold text-foreground">
            {t('tool.regex.note')}:
          </strong>{' '}
          {t('tool.regex.securityNote').replace(
            '{seconds}',
            String(TIME_LIMIT_MS / 1000)
          )}
        </p>
      </div>

      <ShareModal {...shareModalProps} />
    </div>
  );
}
