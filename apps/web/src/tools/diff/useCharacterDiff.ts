import { useMemo } from 'react';
import type { Diff } from 'diff-match-patch';
import { useI18n } from '@/hooks/useI18nHooks';
import { describeWorkerError, useWebWorker, shouldUseWorkerForText } from '@/hooks/useWebWorker';
import { diffCharacters, normalizeText, toOriginalSegments, type IgnoreOptions } from './textDiff';

// Vite only bundles a worker when "new Worker(new URL(...))" is written in one piece
const createDiffWorker = () =>
  new Worker(new URL('../../workers/diff-calculator.worker.ts', import.meta.url), {
    type: 'module',
  });

interface CharacterDiffInput {
  /** The texts as they are in the fields now */
  typedLeft: string;
  typedRight: string;
  /** The texts that are compared, a moment behind the fields */
  left: string;
  right: string;
  options: IgnoreOptions;
  /** False while a view shows that compares lines instead */
  isShown: boolean;
}

/** The character by character comparison, in a worker for long texts */
export function useCharacterDiff({
  typedLeft,
  typedRight,
  left,
  right,
  options,
  isShown,
}: CharacterDiffInput) {
  const { t } = useI18n();
  const comparedLeft = useMemo(() => normalizeText(left, options), [left, options]);
  const comparedRight = useMemo(() => normalizeText(right, options), [right, options]);
  const hasDiff = comparedLeft !== comparedRight;

  // Decided by the fields, so that a paste of a long text moves to the worker at once
  const shouldUseWorker = useMemo(() => {
    const leftShouldUse = shouldUseWorkerForText(typedLeft, 500_000, 10_000);
    const rightShouldUse = shouldUseWorkerForText(typedRight, 500_000, 10_000);
    return leftShouldUse || rightShouldUse;
  }, [typedLeft, typedRight]);

  const workerRequest = useMemo(() => {
    if (!shouldUseWorker || !hasDiff) {
      return null;
    }
    return {
      left: comparedLeft,
      right: comparedRight,
      // Already left out of the texts; the worker would drop line breaks too
      ignoreWhitespace: false,
      ignoreCase: options.ignoreCase,
    };
  }, [shouldUseWorker, hasDiff, comparedLeft, comparedRight, options.ignoreCase]);

  const { result: workerResult, isProcessing, error: workerError } = useWebWorker<
    { left: string; right: string; ignoreWhitespace: boolean; ignoreCase: boolean },
    { success: boolean; diffs?: Diff[]; error?: string }
  >({
    workerUrl: createDiffWorker,
    shouldUseWorker: shouldUseWorker && hasDiff,
    request: workerRequest,
    timeout: 10_000,
  });

  const usesWorkerResult = shouldUseWorker && hasDiff && isShown;
  const error = usesWorkerResult && !isProcessing ? describeWorkerError(workerError, t) : null;
  const isCalculating = usesWorkerResult && !error && (isProcessing || !workerResult);

  const mainThreadDiffs = useMemo(
    () => (shouldUseWorker ? [] : diffCharacters(comparedLeft, comparedRight)),
    [comparedLeft, comparedRight, shouldUseWorker]
  );

  const segments = useMemo(() => {
    if (!isShown || isCalculating) return [];
    return toOriginalSegments(
      shouldUseWorker ? workerResult?.diffs ?? [] : mainThreadDiffs,
      left,
      right,
      options
    );
  }, [isShown, isCalculating, shouldUseWorker, workerResult, mainThreadDiffs, left, right, options]);

  return { hasDiff, segments, isCalculating, error };
}
