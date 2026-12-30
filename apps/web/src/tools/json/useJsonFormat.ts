import { useMemo } from 'react';
import { useI18n } from '@/hooks/useI18nHooks';
import { describeWorkerError, useWebWorker, shouldUseWorkerForText } from '@/hooks/useWebWorker';
import { formatJson, type JsonFormatRequest } from '@/lib/formatJson';
import { indexJsonLines, type JsonLines } from '@/lib/jsonLines';

// Vite only bundles a worker when "new Worker(new URL(...))" is written in one piece
const createJsonWorker = () =>
  new Worker(new URL('../../workers/json-parser.worker.ts', import.meta.url), {
    type: 'module',
  });

interface ParseResult {
  formatted: string;
  minified: string;
  lines?: JsonLines;
  error: string | null;
}

interface JsonFormatInput {
  /** The text as it is in the field now */
  typedInput: string;
  /** The text that is formatted, a moment behind the field */
  input: string;
  indent: 2 | 4;
  sortKeys: boolean;
}

/** The input formatted and minified, in a worker for long texts */
export function useJsonFormat({ typedInput, input, indent, sortKeys }: JsonFormatInput) {
  const { t } = useI18n();

  // Decided by the field, so that a paste of a long text moves to the worker at once
  const shouldUseWorker = useMemo(
    () => shouldUseWorkerForText(typedInput, 1_000_000, 10_000),
    [typedInput]
  );

  const workerRequest = useMemo(() => {
    if (!shouldUseWorker || !input.trim()) {
      return null;
    }
    return { input, indent, sortKeys };
  }, [shouldUseWorker, input, indent, sortKeys]);

  const { result: workerResult, isProcessing, error: workerError } = useWebWorker<
    JsonFormatRequest,
    Partial<ParseResult> & { success: boolean }
  >({
    workerUrl: createJsonWorker,
    shouldUseWorker: shouldUseWorker && !!input.trim(),
    request: workerRequest,
    timeout: 10_000,
  });
  const workerErrorText = describeWorkerError(workerError, t);

  const workerParseResult = useMemo((): ParseResult => {
    // The hook reports failures and timeouts through error, not through result
    return {
      formatted: workerResult?.formatted ?? '',
      minified: workerResult?.minified ?? '',
      lines: workerResult?.lines,
      error: workerErrorText,
    };
  }, [workerResult, workerErrorText]);

  const mainThreadParseResult = useMemo((): ParseResult => {
    const empty = { formatted: '', minified: '' };
    if (!input.trim() || shouldUseWorker) {
      return { ...empty, error: null };
    }

    try {
      const { formatted, minified } = formatJson({ input, indent, sortKeys });
      return { formatted, minified, error: null };
    } catch (error) {
      return { ...empty, error: (error as Error).message };
    }
  }, [input, indent, sortKeys, shouldUseWorker]);

  const parseResult = shouldUseWorker ? workerParseResult : mainThreadParseResult;

  const lines = useMemo(
    () => parseResult.lines ?? indexJsonLines(parseResult.formatted),
    [parseResult.lines, parseResult.formatted]
  );

  return {
    formatted: parseResult.formatted,
    minified: parseResult.minified,
    error: parseResult.error,
    lines,
    isProcessing,
  };
}
