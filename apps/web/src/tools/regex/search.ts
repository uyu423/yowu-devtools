/** All flags in the order in which the tool shows them */
export const ALL_FLAGS = 'gimsuydv';

const MAX_MATCHES = 1000;

/**
 * A replacement such as $' can turn a small text into hundreds of megabytes,
 * which would freeze the page when it shows them.
 */
const MAX_RESULT_LENGTH = 10_000_000;

export interface SearchRequest {
  pattern: string;
  /** Letters the user chose, also those this browser may not know */
  flags: string;
  text: string;
  replacement: { text: string; replacesAll: boolean } | null;
}

/** Start and end in the text */
export type TextRange = [from: number, to: number];

/**
 * Positions instead of texts: 1000 matches can each capture a text of several
 * megabytes, which would be copied from the worker to the page. The text itself
 * is only sent if the browser lacks the d flag.
 */
export type Group = TextRange | string | undefined;

export interface FoundMatch {
  index: number;
  length: number;
  groups: Group[];
  /** Only groups that took part */
  namedGroups: [name: string, group: Group][];
}

export type SearchOutcome =
  | {
      kind: 'found';
      matches: FoundMatch[];
      /** Undefined if there is nothing to replace or the result is too long */
      replaced?: string;
      isResultTooLong: boolean;
    }
  /** The message comes from the browser */
  | { kind: 'invalid'; message: string };

export function getSupportedFlags(): string {
  return [...ALL_FLAGS]
    .filter((flag) => {
      try {
        new RegExp('', flag);
        return true;
      } catch {
        return false;
      }
    })
    .join('');
}

function toFoundMatch(match: RegExpExecArray): FoundMatch {
  const { indices } = match;
  const named: Record<string, Group> = indices
    ? (indices.groups ?? {})
    : (match.groups ?? {});
  return {
    index: match.index,
    length: match[0].length,
    groups: (indices ?? match).slice(1),
    namedGroups: Object.entries(named).filter(([, group]) => group !== undefined),
  };
}

function findMatches(regex: RegExp, text: string): FoundMatch[] {
  if (!regex.global) {
    const match = regex.exec(text);
    return match ? [toFoundMatch(match)] : [];
  }
  const matches: FoundMatch[] = [];
  // matchAll steps over zero-length matches, so this always ends
  for (const match of text.matchAll(regex)) {
    matches.push(toFoundMatch(match));
    if (matches.length === MAX_MATCHES) break;
  }
  return matches;
}

/** Undefined if the result is too long */
function replace(regex: RegExp, text: string, replacement: string) {
  try {
    const result = text.replace(regex, replacement);
    return result.length <= Math.max(MAX_RESULT_LENGTH, 2 * text.length)
      ? result
      : undefined;
  } catch (error) {
    // Longer than a string can be
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

/** Can take forever: call it only in a worker that can be stopped */
export function search(
  { pattern, flags, text, replacement }: SearchRequest,
  supportedFlags: string
): SearchOutcome {
  if (!text) return { kind: 'found', matches: [], isResultTooLong: false };
  const known = [...flags]
    .filter((flag) => supportedFlags.includes(flag))
    .join('');
  // The d flag reports group positions and does not change what matches
  const withPositions =
    supportedFlags.includes('d') && !known.includes('d') ? `${known}d` : known;
  try {
    const matches = findMatches(new RegExp(pattern, withPositions), text);
    if (!replacement) return { kind: 'found', matches, isResultTooLong: false };
    const replaceFlags =
      replacement.replacesAll && !known.includes('g') ? `${known}g` : known;
    const replaced = replace(
      new RegExp(pattern, replaceFlags),
      text,
      replacement.text
    );
    return {
      kind: 'found',
      matches,
      replaced,
      isResultTooLong: replaced === undefined,
    };
  } catch (error) {
    return { kind: 'invalid', message: (error as Error).message };
  }
}
