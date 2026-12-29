import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { MAX_CONTENT_HEIGHT, RowHeights, RowScroller, type RowSource } from './rowScroller';

const LINE_HEIGHT = 20;
const VIEW_HEIGHT = 100;

let resized: () => void;
let disconnect: ReturnType<typeof vi.fn>;
beforeEach(() => {
  disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect = disconnect;
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
    }
  );
});

const rect = (top: number, height: number, left = 0, width = 10) =>
  ({ top, height, bottom: top + height, left, width, right: left + width }) as DOMRect;

/** Each row starts at 10 times its number in the text */
const createSource = (rowNumbers: number[] | number, document: unknown = 'text'): RowSource => {
  const starts =
    typeof rowNumbers === 'number'
      ? Uint32Array.from({ length: rowNumbers }, (_, row) => row * 10)
      : Uint32Array.from(rowNumbers, (row) => row * 10);
  return {
    document,
    rows: { count: starts.length, starts, lines: starts },
    getLength: () => 1,
  };
};

/** A list that is laid out like in a browser. Heights are by number in the text. */
function createList(getHeight: (number: number) => number = () => LINE_HEIGHT) {
  const scroller = new RowScroller();
  const layout = { width: 800, characterWidth: 10, getHeight };
  const element = document.createElement('div');
  const rowsElement = document.createElement('div');
  element.append(rowsElement);
  document.body.append(element);
  element.style.lineHeight = `${LINE_HEIGHT}px`;
  element.style.padding = '0px';
  Object.defineProperty(element, 'clientHeight', { value: VIEW_HEIGHT });
  Object.defineProperty(element, 'clientWidth', { get: () => layout.width });
  element.getBoundingClientRect = () => rect(0, VIEW_HEIGHT, 0, layout.width);
  const append = element.append.bind(element);
  element.append = (probe) => {
    (probe as Element).getBoundingClientRect = () => rect(0, 0, 0, 100 * layout.characterWidth);
    append(probe);
  };

  let isStale = true;
  scroller.subscribe(() => (isStale = true));
  const flush = () => {
    for (let round = 0; isStale; round++) {
      if (round === 20) throw new Error('Never settles');
      isStale = false;
      const { source, first, last, offset } = scroller.getSnapshot();
      let top = offset;
      rowsElement.replaceChildren(
        ...Array.from({ length: last - first }, (_, index) => {
          const row = document.createElement('div');
          const number = source!.rows.starts[first + index] / 10;
          const position = top;
          const height = layout.getHeight(number);
          top += height;
          row.dataset.row = String(first + index);
          row.dataset.number = String(number);
          row.tabIndex = 0;
          row.getBoundingClientRect = () => rect(position - element.scrollTop, height);
          return row;
        })
      );
      scroller.commit();
    }
  };
  const detach = scroller.attach(element);
  // As React does. Otherwise a timer could run after the end of all tests,
  // when there is no window any more.
  onTestFinished(() => {
    detach!();
    element.remove();
  });
  scroller.attachRows(rowsElement);

  const rows = () =>
    ([...rowsElement.children] as HTMLElement[]).map((row) => {
      const { top, bottom } = row.getBoundingClientRect();
      return { number: Number(row.dataset.number), top, bottom };
    });
  return {
    scroller,
    element,
    layout,
    rows,
    detach,
    flush,
    top: (number: number) => rows().find((row) => row.number === number)?.top,
    setSource(source: RowSource) {
      scroller.setSource(source);
      flush();
    },
    scrollBy(distance: number) {
      element.scrollTop += distance;
      scroller.onScroll();
      flush();
    },
    expectFilled() {
      expect(rows()[0].top).toBeLessThanOrEqual(0);
      expect(rows().at(-1)!.bottom).toBeGreaterThanOrEqual(VIEW_HEIGHT);
    },
  };
}

describe('RowHeights', () => {
  it('agrees with plain sums after changes', () => {
    const heights = Array.from({ length: 37 }, (_, row) => 1 + ((row * 7) % 5));
    const tree = new RowHeights(heights.length, (row) => heights[row]);
    for (const [row, height] of [
      [0, 11],
      [36, 2],
      [17, 40],
    ]) {
      heights[row] = height;
      tree.set(row, height);
    }
    let sum = 0;
    heights.forEach((height, row) => {
      expect(tree.get(row)).toBe(height);
      expect(tree.getOffset(row)).toBe(sum);
      expect(tree.findRow(sum)).toBe(row);
      expect(tree.findRow(sum + height - 0.5)).toBe(row);
      sum += height;
    });
    expect(tree.total).toBe(sum);
    expect(tree.findRow(-5)).toBe(0);
    expect(tree.findRow(sum + 5)).toBe(36);
  });

  it('accepts an empty list', () => {
    const tree = new RowHeights(0, () => 1);
    expect(tree.total).toBe(0);
    expect(tree.findRow(10)).toBe(0);
  });
});

describe('rows of different heights', () => {
  const getHeight = (number: number) => 20 + (number % 7) * 30;

  it('moves the content exactly as far as the user scrolls, although heights were guessed', () => {
    const list = createList(getHeight);
    list.setSource(createSource(1000));
    list.expectFilled();
    list.scrollBy(6000);
    list.expectFilled();
    // Upwards, rows with unknown heights appear above the visible ones
    for (let step = 0; step < 40; step++) {
      const { number, top } = list.rows().find((row) => row.bottom > 0)!;
      list.scrollBy(-30);
      expect(list.top(number)).toBeCloseTo(top + 30, 3);
      list.expectFilled();
    }
  });

  it('reaches both ends', () => {
    const list = createList(getHeight);
    list.setSource(createSource(200));
    list.scroller.scrollToRow(199, 'nearest');
    list.flush();
    list.scroller.scrollToRow(199, 'nearest');
    list.flush();
    expect(list.rows().at(-1)).toMatchObject({ number: 199 });
    expect(list.rows().at(-1)!.bottom).toBeCloseTo(VIEW_HEIGHT, 3);
    list.scroller.scrollToRow(0, 'nearest');
    list.flush();
    expect(list.top(0)).toBe(0);
  });

  it('renders few rows', () => {
    const list = createList();
    list.setSource(createSource(100_000));
    list.scrollBy(1_000_000);
    // 100 px and 300 px on both sides
    expect(list.rows().length).toBeLessThanOrEqual(37);
    expect(list.top(50_000)).toBe(0);
  });

  it('ignores a scroll event without a movement and one after removal', () => {
    const list = createList();
    list.setSource(createSource(100));
    const before = list.scroller.getSnapshot();
    list.scroller.onScroll();
    expect(list.scroller.getSnapshot()).toBe(before);
    list.detach!();
    expect(disconnect).toHaveBeenCalledOnce();
    list.scrollBy(500);
    resized();
    expect(list.scroller.getSnapshot()).toBe(before);
  });
});

describe('changed rows', () => {
  it('keeps the row at the top when rows above it disappear', () => {
    const list = createList((number) => (number % 2 ? 50 : 20));
    list.setSource(createSource(300));
    list.scrollBy(3000);
    const { number, top } = list.rows().find((row) => row.bottom > 0)!;
    const remaining = Array.from({ length: 300 }, (_, row) => row).filter(
      (row) => row < 5 || row > 40
    );
    list.setSource(createSource(remaining));
    expect(list.top(number)).toBeCloseTo(top, 3);
  });

  it('forgets the heights of another text', () => {
    const list = createList(() => 60);
    list.setSource(createSource(10));
    expect(list.scroller.getSnapshot().height).toBe(600);
    list.layout.getHeight = () => LINE_HEIGHT;
    list.setSource(createSource(10, 'other'));
    expect(list.scroller.getSnapshot().height).toBe(200);
  });
});

describe('more rows than the height of an element allows', () => {
  const COUNT = 1_000_000; // 20 million pixels
  const open = () => {
    const list = createList();
    list.setSource(createSource(COUNT));
    return list;
  };

  it('jumps in proportion and scrolls by pixels', () => {
    vi.useFakeTimers();
    const list = open();
    expect(list.scroller.getSnapshot().height).toBe(MAX_CONTENT_HEIGHT);
    list.scrollBy((MAX_CONTENT_HEIGHT - VIEW_HEIGHT) / 2);
    const { number, top } = list.rows().find((row) => row.bottom > 0)!;
    expect(Math.abs(number - COUNT / 2)).toBeLessThan(10);
    list.scrollBy(30);
    expect(list.top(number)).toBeCloseTo(top - 30, 3);
    list.expectFilled();
    // The scroll bar is corrected afterwards without moving the content
    vi.advanceTimersByTime(1000);
    list.flush();
    expect(list.top(number)).toBeCloseTo(top - 30, 3);
  });

  it('leaves no timer behind when the list is removed', () => {
    vi.useFakeTimers();
    const list = open();
    list.scrollBy(30);
    list.layout.width = 400;
    resized();
    expect(vi.getTimerCount()).toBe(2);
    list.detach!();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reaches the last and the first row', () => {
    const list = open();
    list.scrollBy(MAX_CONTENT_HEIGHT - VIEW_HEIGHT);
    expect(list.rows().at(-1)).toMatchObject({ number: COUNT - 1, bottom: VIEW_HEIGHT });
    list.scrollBy(-(MAX_CONTENT_HEIGHT - VIEW_HEIGHT));
    expect(list.top(0)).toBe(0);
  });

  it('goes on where the scroll bar ends too early', () => {
    const list = open();
    list.scroller.scrollToRow(20, 'center');
    list.flush();
    expect(list.top(20)).toBeCloseTo(40, 3);
    // 360 px from the start, for which the scroll bar has only half as many
    list.scrollBy(-list.element.scrollTop);
    expect(list.top(20)).toBeCloseTo(220, 0);
    expect(list.element.scrollTop).toBeGreaterThan(0);
  });
});

describe('size of the list', () => {
  it('lists rows by the new width after a pause, at the same row', () => {
    vi.useFakeTimers();
    const list = createList();
    expect(list.scroller.getSnapshot().columns).toBe(80);
    list.setSource(createSource(1000));
    list.scrollBy(4000);
    expect(list.top(200)).toBe(0);
    list.layout.width = 400;
    resized();
    expect(list.scroller.getSnapshot().columns).toBe(80);
    vi.advanceTimersByTime(1000);
    list.flush();
    expect(list.scroller.getSnapshot().columns).toBe(40);
    expect(list.top(200)).toBe(0);
  });

  it('keeps everything if the width stays the same', () => {
    const list = createList();
    list.setSource(createSource(1000));
    const before = list.scroller.getSnapshot();
    resized();
    expect(list.scroller.getSnapshot()).toBe(before);
  });
});

describe('scrolling to an element', () => {
  it('scrolls to a match far down and far right in its row', () => {
    const list = createList((number) => (number === 50 ? 900 : LINE_HEIGHT));
    list.setSource(createSource(100));
    const find = vi.spyOn(HTMLElement.prototype, 'querySelector').mockImplementation(function (
      this: HTMLElement
    ) {
      const row = [...this.children].find((child) => (child as HTMLElement).dataset.number === '50');
      if (!row) return null;
      const mark = document.createElement('mark');
      const { top } = row.getBoundingClientRect();
      mark.getBoundingClientRect = () => rect(top + 700, 20, 1000, 40);
      return mark;
    });
    list.scroller.reveal(50, 'mark');
    list.flush();
    find.mockRestore();
    const matchTop = list.top(50)! + 700;
    expect(matchTop).toBeGreaterThanOrEqual(0);
    expect(matchTop + 20).toBeLessThanOrEqual(VIEW_HEIGHT);
    expect(list.element.scrollLeft).toBe(1000 - (800 - 40) / 2);
  });

  it('focuses a row, and scrolls only if it is not visible', () => {
    const list = createList();
    list.setSource(createSource(500));
    list.scroller.focus(3, '[data-number="3"]');
    list.flush();
    expect((document.activeElement as HTMLElement).dataset.number).toBe('3');
    expect(list.element.scrollTop).toBe(0);
    list.scroller.focus(400, '[data-number="400"]');
    list.flush();
    expect((document.activeElement as HTMLElement).dataset.number).toBe('400');
    expect(list.top(400)).toBe(VIEW_HEIGHT - LINE_HEIGHT);
    list.scroller.focus(100, '[data-number="100"]');
    list.flush();
    expect(list.top(100)).toBe(0);
  });
});
