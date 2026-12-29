/**
 * Decides which rows of a long list are rendered, for rows of different heights.
 *
 * Heights start as estimates and are corrected once a row was rendered, without moving what
 * the user is looking at. Browsers limit the height of an element, so the scroll bar of a
 * very long list covers less than the full height: then small movements scroll as usual and
 * jumps lead to the proportional position.
 */

import { findLast, type TextRows } from './jsonLines';

export interface RowSource {
  /** The same for all sources that list rows of the same text */
  document: unknown;
  rows: TextRows;
  /** Characters in a row, to estimate its height */
  getLength: (row: number) => number;
}

export interface RowWindow {
  source: RowSource | null;
  /** Characters that fit into a line */
  columns: number;
  /** Rendered rows: from first, up to but without last */
  first: number;
  last: number;
  /** Position of the first rendered row and height of the content, in pixels */
  offset: number;
  height: number;
}

/** Firefox ignores heights above about 17.8 million pixels, other browsers above 33 */
export const MAX_CONTENT_HEIGHT = 10_000_000;
/** Rendered above and below the visible part, in pixels */
const OVERSCAN = 300;
/** Used until the browser has laid out the list */
const DEFAULT = { height: 600, columns: 80, lineHeight: 20 };
const RESIZE_DELAY_MS = 100;
const ALIGN_DELAY_MS = 150;

/** Row heights with fast sums (a Fenwick tree): millions of rows stay cheap */
export class RowHeights {
  readonly count: number;
  private readonly heights: Float32Array;
  private readonly sums: Float64Array;

  constructor(count: number, getHeight: (row: number) => number) {
    this.count = count;
    this.heights = new Float32Array(count);
    this.sums = new Float64Array(count + 1);
    for (let row = 0; row < count; row++) {
      this.heights[row] = getHeight(row);
      this.sums[row + 1] += this.heights[row];
      const next = row + 1 + ((row + 1) & -(row + 1));
      if (next <= count) this.sums[next] += this.sums[row + 1];
    }
  }

  get(row: number): number {
    return this.heights[row];
  }

  set(row: number, height: number) {
    const before = this.heights[row];
    this.heights[row] = height;
    const change = this.heights[row] - before;
    for (let at = row + 1; at <= this.count; at += at & -at) this.sums[at] += change;
  }

  /** Height of all rows before this one */
  getOffset(row: number): number {
    let sum = 0;
    for (let at = row; at > 0; at -= at & -at) sum += this.sums[at];
    return sum;
  }

  get total(): number {
    return this.getOffset(this.count);
  }

  /** Row at a vertical position */
  findRow(position: number): number {
    let row = 0;
    let rest = position;
    for (let step = 2 ** Math.floor(Math.log2(this.count || 1)); step > 0; step = step >> 1) {
      if (row + step <= this.count && this.sums[row + step] <= rest) {
        row += step;
        rest -= this.sums[row];
      }
    }
    return Math.max(0, Math.min(row, this.count - 1));
  }
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

/** A store for useSyncExternalStore, see useRowScroller */
export class RowScroller {
  private element: HTMLElement | null = null;
  private rowsElement: HTMLElement | null = null;
  private source: RowSource | null = null;
  private heights = new RowHeights(0, () => 0);
  /** Heights that differ from the estimate, by the offset of the row in the text */
  private readonly measured = new Map<number, number>();
  private metrics = DEFAULT;
  private hasMetrics = false;
  /** Position in the full height; differs from scrollTop only for very long lists */
  private top = 0;
  private scrollTop = 0;
  /** Set once the new content height is rendered */
  private nextScrollTop: number | null = null;
  /** Selector of an element to scroll to or focus as soon as it is rendered */
  private awaited: { selector: string; focus: boolean } | null = null;
  private resizeTimer: number | undefined;
  private alignTimer: number | undefined;
  private readonly listeners = new Set<() => void>();
  private snapshot: RowWindow = {
    source: null,
    columns: DEFAULT.columns,
    first: 0,
    last: 0,
    offset: 0,
    height: 0,
  };

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  /** Ref of the scrolling element */
  attach = (element: HTMLElement | null) => {
    if (!element) return;
    this.element = element;
    this.resize();
    const observer = new ResizeObserver(this.resize);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(this.resizeTimer);
      window.clearTimeout(this.alignTimer);
      this.element = null;
    };
  };

  /** Ref of the element whose children are the rows, each with data-row */
  attachRows = (element: HTMLElement | null) => {
    this.rowsElement = element;
  };

  setSource(source: RowSource) {
    const { source: previous, top } = this;
    const row = this.heights.findRow(top);
    const inside = top - this.heights.getOffset(row);
    const isSameText = previous?.document === source.document;
    if (!isSameText) this.measured.clear();

    this.source = source;
    this.estimate();
    this.moveTo(
      previous && isSameText
        ? this.heights.getOffset(findLast(source.rows.starts, previous.rows.starts[row])) + inside
        : top
    );
  }

  onScroll = () => {
    if (!this.element) return;
    const position = this.element.scrollTop;
    const moved = position - this.scrollTop;
    if (moved === 0) return;
    this.scrollTop = position;

    const total = this.heights.total;
    if (total <= MAX_CONTENT_HEIGHT) {
      this.top = position;
      this.emit();
      return;
    }

    const maxTop = total - this.metrics.height;
    const maxScrollTop = MAX_CONTENT_HEIGHT - this.metrics.height;
    if (Math.abs(moved) > 2 * this.metrics.height) {
      this.top = clamp((position / maxScrollTop) * maxTop, maxTop);
    } else {
      this.top = clamp(this.top + moved, maxTop);
      const isAtEnd = moved < 0 ? position <= 0 : position >= maxScrollTop - 1;
      if (isAtEnd) {
        // The scroll bar has reached the end before the content did
        this.align();
        return;
      }
    }
    this.emit();
    window.clearTimeout(this.alignTimer);
    this.alignTimer = window.setTimeout(this.align, ALIGN_DELAY_MS);
  };

  /** Moves the row into view. Does nothing for "nearest" if it already is. */
  scrollToRow(row: number, block: 'center' | 'nearest') {
    const { height } = this.metrics;
    const start = this.heights.getOffset(row);
    const size = this.heights.get(row);
    if (block === 'center') {
      this.moveTo(start - Math.max(0, height - size) / 2);
    } else if (start < this.top) {
      this.moveTo(start);
    } else if (start + size > this.top + height) {
      this.moveTo(start + size - height);
    } else {
      this.commit();
    }
  }

  /** Scrolls to a row and then to an element in it, which may be far down in a long row */
  reveal(row: number, selector: string) {
    this.awaited = { selector, focus: false };
    this.scrollToRow(row, 'center');
  }

  focus = (row: number, selector: string) => {
    this.awaited = { selector, focus: true };
    this.scrollToRow(row, 'nearest');
  };

  /** To be called after each rendering */
  commit() {
    const { element } = this;
    if (element && this.nextScrollTop !== null) {
      if (Math.abs(element.scrollTop - this.nextScrollTop) >= 1) {
        element.scrollTop = this.nextScrollTop;
      }
      this.nextScrollTop = null;
      this.scrollTop = element.scrollTop;
      if (this.heights.total <= MAX_CONTENT_HEIGHT) this.top = this.scrollTop;
    }
    this.measure();
    this.finishAwaited();
  }

  private finishAwaited() {
    const { element, awaited } = this;
    const target = awaited && this.rowsElement?.querySelector<HTMLElement>(awaited.selector);
    if (!element || !target) return;
    this.awaited = null;
    if (awaited.focus) {
      target.focus({ preventScroll: true });
      return;
    }
    const view = element.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (box.left < view.left || box.right > view.right) {
      element.scrollLeft += box.left - view.left - (view.width - box.width) / 2;
    }
    if (box.top < view.top || box.bottom > view.bottom) {
      this.moveTo(this.top + box.top - view.top - view.height / 2);
    }
  }

  /** Replaces estimates by real heights and keeps the row at the top where it is */
  private measure() {
    const changes: [number, number][] = [];
    for (const child of this.rowsElement?.children ?? []) {
      const row = Number((child as HTMLElement).dataset.row);
      const { height } = child.getBoundingClientRect();
      // Rows outside the window (pinned) have no number, hidden ones no height
      if (Number.isNaN(row) || height === 0) continue;
      if (Math.abs(height - this.heights.get(row)) > 0.1) changes.push([row, height]);
    }
    if (changes.length === 0) return;

    const row = this.heights.findRow(this.top);
    const inside = this.top - this.heights.getOffset(row);
    for (const [changed, height] of changes) {
      this.heights.set(changed, height);
      this.measured.set(this.source!.rows.starts[changed], height);
    }
    this.moveTo(this.heights.getOffset(row) + Math.min(inside, this.heights.get(row)));
  }

  private moveTo(top: number) {
    const { height } = this.metrics;
    const { total } = this.heights;
    const maxTop = Math.max(0, total - height);
    this.top = clamp(top, maxTop);
    this.nextScrollTop = this.top;
    if (total > MAX_CONTENT_HEIGHT) {
      const maxScrollTop = MAX_CONTENT_HEIGHT - height;
      this.nextScrollTop = (this.top / maxTop) * maxScrollTop;
      // Less than a pixel from the end the scroll bar could not move any further
      if (this.nextScrollTop < 1) this.top = this.nextScrollTop = 0;
      if (this.nextScrollTop > maxScrollTop - 1) {
        this.top = maxTop;
        this.nextScrollTop = maxScrollTop;
      }
    }
    this.scrollTop = this.nextScrollTop;
    // Nothing will be rendered if the window stays the same
    if (!this.emit()) this.commit();
  }

  /** Puts the scroll bar where it belongs for the current position */
  private align = () => {
    window.clearTimeout(this.alignTimer);
    this.moveTo(this.top);
  };

  private resize = () => {
    const { element } = this;
    if (!element) return;
    const metrics = readMetrics(element);
    const { columns, lineHeight } = this.metrics;
    this.metrics = { ...metrics, columns, lineHeight };
    const isFirst = !this.hasMetrics;
    this.hasMetrics = true;
    if (metrics.columns === columns && metrics.lineHeight === lineHeight) {
      this.emit();
      return;
    }

    const apply = () => {
      this.metrics = metrics;
      const row = this.heights.findRow(this.top);
      this.measured.clear();
      this.estimate();
      this.moveTo(this.heights.getOffset(row));
    };
    window.clearTimeout(this.resizeTimer);
    // The width changes with every frame while a panel is dragged
    if (isFirst) apply();
    else this.resizeTimer = window.setTimeout(apply, RESIZE_DELAY_MS);
  };

  private estimate() {
    const { source, metrics } = this;
    if (!source) return;
    this.heights = new RowHeights(
      source.rows.count,
      (row) => Math.ceil(Math.max(1, source.getLength(row)) / metrics.columns) * metrics.lineHeight
    );
    this.measured.forEach((height, start) => {
      const row = findLast(source.rows.starts, start);
      if (source.rows.starts[row] === start) this.heights.set(row, height);
    });
  }

  /** Returns whether there is something new to render */
  private emit(): boolean {
    const { heights, top, metrics, snapshot } = this;
    const { total, count } = heights;
    const first = heights.findRow(top - OVERSCAN);
    const start = heights.getOffset(first);
    const next: RowWindow = {
      source: this.source,
      columns: metrics.columns,
      first,
      last: Math.min(count, heights.findRow(top + metrics.height + OVERSCAN) + 1),
      offset: total <= MAX_CONTENT_HEIGHT ? start : this.scrollTop + start - top,
      height: Math.min(total, MAX_CONTENT_HEIGHT),
    };
    const keys = Object.keys(next) as (keyof RowWindow)[];
    if (keys.every((key) => next[key] === snapshot[key])) return false;
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
    return true;
  }
}

function readMetrics(element: HTMLElement): typeof DEFAULT {
  const style = getComputedStyle(element);
  const probe = document.createElement('div');
  // Wide, because the width of one character is not a whole number of pixels
  probe.style.cssText = 'position:absolute;visibility:hidden;width:100ch';
  element.append(probe);
  const characterWidth = probe.getBoundingClientRect().width / 100;
  probe.remove();
  const width =
    element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  return {
    height: element.clientHeight || DEFAULT.height,
    columns:
      characterWidth > 0 && width > 0
        ? Math.max(1, Math.floor(width / characterWidth + 0.01))
        : DEFAULT.columns,
    lineHeight: parseFloat(style.lineHeight) || DEFAULT.lineHeight,
  };
}
