import { useCallback, useEffect, useMemo, useState } from 'react';

export interface TextMatch {
  /** Offset in the text */
  start: number;
  /** Grows whenever the user asks to see a match; 0 before the first time */
  request: number;
}

export interface TextSearch {
  /** Length of every match */
  length: number;
  /** Offsets of the matches, ascending */
  matches: number[];
  current: TextMatch | null;
}

/** Longer texts are searched in parts, with pauses for the browser */
const PART_LENGTH = 1_000_000;
export const MAX_MATCHES = 1_000_000;

/** Browsers reject very long patterns, for example if a whole document was pasted */
const MAX_PATTERN_LENGTH = 1000;

/** Finds matches that start in one part of the text and do not overlap earlier ones */
function searchPart(text: string, query: string, from: number, matches: number[]) {
  const part = text.slice(from, from + PART_LENGTH + query.length - 1);
  const pattern =
    query.length <= MAX_PATTERN_LENGTH
      ? new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
      : null;
  const findFrom = (at: number) => {
    // Longer texts must have the same case
    if (!pattern) return part.indexOf(query, at);
    pattern.lastIndex = at;
    return pattern.exec(part)?.index ?? -1;
  };
  const last = matches.at(-1);
  let at = findFrom(last === undefined ? 0 : Math.max(0, last + query.length - from));
  while (at !== -1 && matches.length < MAX_MATCHES) {
    matches.push(from + at);
    at = findFrom(at + query.length);
  }
}

const NONE: number[] = [];

/**
 * Finds a text without regard to case and steps through the matches.
 */
export function useTextSearch(text: string, query: string) {
  const needle = query.trim() ? query : '';
  const isShort = text.length <= PART_LENGTH;
  const shortMatches = useMemo(() => {
    if (!isShort || !needle) return NONE;
    const matches: number[] = [];
    searchPart(text, needle, 0, matches);
    return matches;
  }, [text, needle, isShort]);

  const [found, setFound] = useState({ text: '', needle: '', matches: NONE });
  useEffect(() => {
    if (isShort || !needle) return;
    const matches: number[] = [];
    let from = 0;
    const searchNext = () => {
      searchPart(text, needle, from, matches);
      from += PART_LENGTH;
      if (from < text.length && matches.length < MAX_MATCHES) {
        timer = window.setTimeout(searchNext);
      } else {
        setFound({ text, needle, matches });
      }
    };
    // Not for every key while the user is still typing
    let timer = window.setTimeout(searchNext, 200);
    return () => window.clearTimeout(timer);
  }, [text, needle, isShort]);

  const isFound = found.text === text && found.needle === needle;
  const matches = isShort || !needle ? shortMatches : isFound ? found.matches : NONE;

  // The first match of a new query is shown, but not the one of a query from the last visit
  const [position, setPosition] = useState({ needle, index: 0, request: 0 });
  if (position.needle !== needle) {
    setPosition({ needle, index: 0, request: position.request + 1 });
  }
  const count = matches.length;
  const index = Math.min(position.index, count - 1);
  const move = useCallback(
    (step: 1 | -1) =>
      setPosition((previous) => ({
        ...previous,
        // The text may have fewer matches than before
        index: (Math.min(previous.index, count - 1) + step + count) % count,
        request: previous.request + 1,
      })),
    [count]
  );

  const start = matches[index];
  const { request } = position;
  const search = useMemo(
    (): TextSearch => ({
      length: needle.length,
      matches,
      current: start === undefined ? null : { start, request },
    }),
    [needle, matches, start, request]
  );
  return {
    search,
    /** From 1, or 0 without a match */
    position: index + 1,
    count,
    isSearching: needle !== '' && !isShort && !isFound,
    move,
  };
}
