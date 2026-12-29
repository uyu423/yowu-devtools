import { useEffect, useState, useSyncExternalStore } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { SearchRequest } from './search';
import { createSearchClient } from './searchClient';

// Vite only bundles a worker when "new Worker(new URL(...))" is written in one piece
const createRegexWorker = () =>
  new Worker(new URL('../../workers/regex.worker.ts', import.meta.url), {
    type: 'module',
  });

/** Searches as soon as the request (a memoised value) has not changed for a moment */
export function useRegexSearch(request: SearchRequest | null) {
  const [client] = useState(() => createSearchClient(createRegexWorker));
  const { supportedFlags, running, finished, features } = useSyncExternalStore(
    client.subscribe,
    client.getState
  );
  const settledRequest = useDebouncedValue(request, 200);

  useEffect(() => () => client.stop(), [client]);
  useEffect(() => client.search(settledRequest), [client, settledRequest]);

  const last = request && finished;
  const outcome = last?.request === request ? last?.outcome : undefined;
  return {
    supportedFlags,
    /** Undefined until the search for this request has ended */
    outcome,
    isPending: request !== null && !outcome,
    isRetrying: outcome !== undefined && running === request,
    /** Matches with their text. They belong to an older request while `isPending`. */
    found:
      last?.outcome.kind === 'found'
        ? { ...last.outcome, text: last.request.text }
        : null,
    /** Stay until those of the next pattern are there, so that the section stays open */
    features: (request && features?.groups) ?? [],
    retry: client.retry,
  };
}
