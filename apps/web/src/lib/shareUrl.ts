import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';

const PARAM = 'd';

export interface ShareEnvelope<T> {
  v?: number;
  tool: string;
  state: T;
}

/**
 * Shared state travels in the URL fragment: browsers never send that part to
 * a server. On page load an inline script in index.html moves it on into
 * history.state, because ad scripts read the full address.
 */
export function buildShareHash<T>(envelope: ShareEnvelope<T>): string {
  return `#${PARAM}=${compressToEncodedURIComponent(JSON.stringify(envelope))}`;
}

/** Compressing this much takes a few milliseconds, all of a large document takes seconds */
const MEASURED_LENGTH = 100_000;

/**
 * Length of buildShareHash(). For a large state it stops as soon as the link is certainly
 * longer than the maximum; `isMinimum` is true then.
 */
export function measureShareHash<T>(
  envelope: ShareEnvelope<T>,
  maxLength: number
): { length: number; isMinimum: boolean } {
  const json = JSON.stringify(envelope);
  const prefix = `#${PARAM}=`.length;
  if (json.length > MEASURED_LENGTH) {
    const length =
      prefix + compressToEncodedURIComponent(json.slice(0, MEASURED_LENGTH)).length;
    if (length > maxLength) return { length, isMinimum: true };
  }
  return { length: prefix + compressToEncodedURIComponent(json).length, isMinimum: false };
}

/** Router state set by the inline script, as opposed to state from another tool */
export function hasSharedPayload(
  state: unknown
): state is { sharedPayload: string } {
  return (
    typeof state === 'object' &&
    state !== null &&
    typeof (state as { sharedPayload?: unknown }).sharedPayload === 'string'
  );
}

/** The fragment is still read for links opened within a running page. */
export function readSharePayload(location: {
  hash: string;
  state?: unknown;
}): string | null {
  return (
    new URLSearchParams(location.hash.slice(1)).get(PARAM) ??
    (hasSharedPayload(location.state) ? location.state.sharedPayload : null)
  );
}

/** Returns null for a broken payload or one that belongs to another tool. */
export function decodeSharePayload<T>(
  payload: string,
  toolId: string
): T | null {
  try {
    const json = decompressFromEncodedURIComponent(payload);
    if (!json) return null;
    const envelope = JSON.parse(json) as ShareEnvelope<T>;
    return envelope.tool === toolId ? envelope.state : null;
  } catch {
    return null;
  }
}
