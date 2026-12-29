import { useMemo } from 'react';
import {
  shouldUseWorkerForText,
  useWebWorker,
  type WorkerError,
} from '@/hooks/useWebWorker';
import type { CompareRequest } from '@/workers/api-diff.worker';
import { compareBodies, type BodyComparison } from '../utils/comparison';
import type { Responses } from './useApiDiffExecutor';

const createWorker = () =>
  new Worker(new URL('../../../workers/api-diff.worker.ts', import.meta.url), {
    type: 'module',
  });

// Lower than the default: both bodies are parsed, compared and formatted
const isLarge = (body: string | null) =>
  body !== null && shouldUseWorkerForText(body, 500_000, 10_000);

export interface ComparisonState {
  /** Null without responses, while they are compared and after an error */
  comparison: BodyComparison | null;
  isComparing: boolean;
  error: WorkerError | null;
}

/** Compares the bodies of both responses once, large ones in a worker */
export function useComparison(responses: Responses | null): ComparisonState {
  const request = useMemo<CompareRequest | null>(
    () =>
      responses && {
        a: responses.responseA.rawBody,
        b: responses.responseB.rawBody,
      },
    [responses]
  );
  const usesWorker = useMemo(
    () => request !== null && (isLarge(request.a) || isLarge(request.b)),
    [request]
  );

  const direct = useMemo(
    () =>
      request && !usesWorker ? compareBodies(request.a, request.b) : null,
    [request, usesWorker]
  );
  const { result, isProcessing, error } = useWebWorker<
    CompareRequest,
    BodyComparison
  >({ workerUrl: createWorker, shouldUseWorker: usesWorker, request });

  return {
    comparison: usesWorker ? (isProcessing ? null : result) : direct,
    isComparing: usesWorker && isProcessing,
    error: usesWorker ? error : null,
  };
}
