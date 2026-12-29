import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { findLast } from '@/lib/jsonLines';
import { RowScroller, type RowSource } from '@/lib/rowScroller';
import type { TextMatch } from './useTextSearch';

/** The current match, marked by renderMatches */
const CURRENT_MATCH = 'mark[data-current]';

/**
 * Renders only the visible rows of a long list.
 *
 * @param createSource Must be memoized: a new function lists the rows again
 * @param match Scrolled into view for each new request of the search
 */
export function useRowScroller(
  createSource: (columns: number) => RowSource,
  match?: TextMatch | null
) {
  const [scroller] = useState(() => new RowScroller());
  const view = useSyncExternalStore(scroller.subscribe, scroller.getSnapshot);
  const source = useMemo(() => createSource(view.columns), [createSource, view.columns]);
  const revealedRef = useRef(0);

  useLayoutEffect(() => scroller.setSource(source), [scroller, source]);
  useLayoutEffect(() => scroller.commit());
  useLayoutEffect(() => {
    if (!match || match.request === revealedRef.current) return;
    revealedRef.current = match.request;
    scroller.reveal(findLast(source.rows.starts, match.start), CURRENT_MATCH);
  }, [scroller, source, match]);

  return {
    view,
    /** For the scrolling element, which must have a limited height */
    containerRef: scroller.attach,
    onScroll: scroller.onScroll,
    /** For the element whose children are the rows, each with data-row */
    rowsRef: scroller.attachRows,
    /** Scrolls to a row if necessary and focuses the element with this selector */
    focusRow: scroller.focus,
  };
}
