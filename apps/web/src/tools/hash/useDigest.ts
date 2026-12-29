import { useEffect, useMemo, useState } from 'react';
import { calculateDigest, digestBytes, type HashAlgorithm } from '@/lib/hash';

/**
 * Text up to this length is hashed while rendering, which takes a few milliseconds at
 * most, so its digest is never out of date.
 */
const MAX_SYNC_TEXT_LENGTH = 64 * 1024;

export interface DigestRequest {
  source: string | File;
  algorithm: HashAlgorithm;
  /** Calculates an HMAC when present */
  key?: Uint8Array;
}

type Outcome =
  | { digest: Uint8Array; error?: undefined }
  | { digest?: undefined; error: unknown };

function digestShortText({ source, ...options }: DigestRequest): Outcome {
  try {
    const bytes = new TextEncoder().encode(source as string);
    return { digest: digestBytes(bytes, options) };
  } catch (error) {
    return { error };
  }
}

/** Null while there is no request or its calculation is still running */
export function useDigest(
  /** A new object for every change of the input or the settings */
  request: DigestRequest | null,
  /** False while the user types: a long calculation waits for the end */
  isSettled: boolean
): Outcome | null {
  // Together with its request: an outcome is only shown for this very request
  const [finished, setFinished] = useState<{
    request: DigestRequest;
    outcome: Outcome;
  } | null>(null);

  const isShortText =
    typeof request?.source === 'string' &&
    request.source.length <= MAX_SYNC_TEXT_LENGTH;
  const shortTextOutcome = useMemo(
    () => (request && isShortText ? digestShortText(request) : null),
    [request, isShortText]
  );

  // Files and long text; a newer request aborts the previous calculation
  useEffect(() => {
    if (!request || isShortText || !isSettled) return;

    const controller = new AbortController();
    const { signal } = controller;
    const finish = (outcome: Outcome) => {
      if (!signal.aborted) setFinished({ request, outcome });
    };

    const { source, ...options } = request;
    calculateDigest(
      typeof source === 'string' ? new TextEncoder().encode(source) : source,
      { ...options, signal }
    ).then(
      (digest) => finish({ digest }),
      (error: unknown) => finish({ error })
    );
    return () => controller.abort();
  }, [request, isShortText, isSettled]);

  return (
    shortTextOutcome ??
    (request && finished?.request === request ? finished.outcome : null)
  );
}
