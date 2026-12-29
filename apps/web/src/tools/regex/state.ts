import { ALL_FLAGS, type SearchRequest } from './search';

export interface RegexToolState {
  pattern: string;
  flags: {
    g: boolean; // global
    i: boolean; // ignore case
    m: boolean; // multiline
    s: boolean; // dotAll
    u: boolean; // unicode
    y: boolean; // sticky
    d?: boolean; // hasIndices, not in every browser
    v?: boolean; // unicodeSets, not in every browser
  };
  text: string;
  replacementEnabled: boolean;
  replacement: string;
  replaceMode: 'first' | 'all';
  selectedMatchIndex?: number;
}

export type Flag = keyof RegexToolState['flags'];

export const DEFAULT_STATE: RegexToolState = {
  pattern: '',
  flags: {
    g: false,
    i: false,
    m: false,
    s: false,
    u: false,
    y: false,
  },
  text: '',
  replacementEnabled: false,
  replacement: '',
  replaceMode: 'first',
};

/** Everything but the selected match, which only matters for the view */
export function getSharedState({
  pattern,
  flags,
  text,
  replacementEnabled,
  replacement,
  replaceMode,
}: RegexToolState): Partial<RegexToolState> {
  return { pattern, flags, text, replacementEnabled, replacement, replaceMode };
}

/** Null without a pattern: there is nothing to search for or to explain */
export function toSearchRequest({
  pattern,
  flags,
  text,
  replacementEnabled,
  replacement,
  replaceMode,
}: Omit<RegexToolState, 'selectedMatchIndex'>): SearchRequest | null {
  if (!pattern) return null;
  return {
    pattern,
    flags: [...ALL_FLAGS].filter((flag) => flags[flag as Flag]).join(''),
    text,
    replacement: replacementEnabled
      ? { text: replacement, replacesAll: replaceMode === 'all' }
      : null,
  };
}
