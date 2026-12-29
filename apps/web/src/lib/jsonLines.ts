/**
 * Lines and rows of large texts in typed arrays.
 *
 * In indented JSON every line is one row of the tree: a value, an opening or a closing
 * bracket. The tree therefore needs no parsed value, only the text and the numbers below,
 * which a worker can hand over without copying.
 */

export interface JsonLines {
  /** Offset of each line in the text */
  starts: Uint32Array;
  /** For an opening bracket the line of the closing one, otherwise 0 */
  ends: Uint32Array;
  /** For an opening bracket the number of items or keys */
  counts: Uint32Array;
  /** Line of the enclosing opening bracket plus 1, or 0 at the top level */
  parents: Uint32Array;
  /** Spaces per level */
  indent: number;
  /** Length of the longest line */
  maxLength: number;
}

/** Rows to display: a line, or a part of a very long one */
export interface TextRows {
  count: number;
  /** Line of each row */
  lines: Uint32Array;
  /** Offset of each row in the text, ascending */
  starts: Uint32Array;
}

/** Longer lines are split into rows, so that no single row gets slow to lay out */
const MAX_ROW_LENGTH = 2000;

const COMMA = 44;
const OPENING = new Set(['{', '['].map((char) => char.charCodeAt(0)));
const CLOSING = new Set(['}', ']'].map((char) => char.charCodeAt(0)));

function countLines(text: string): number {
  let count = 1;
  for (let at = text.indexOf('\n'); at !== -1; at = text.indexOf('\n', at + 1)) count++;
  return count;
}

/** Lines of any text */
export function indexTextLines(text: string): Pick<JsonLines, 'starts' | 'maxLength'> {
  const starts = new Uint32Array(countLines(text));
  let maxLength = 0;
  for (let line = 0; line < starts.length; line++) {
    const newline = text.indexOf('\n', starts[line]);
    const end = newline === -1 ? text.length : newline;
    maxLength = Math.max(maxLength, end - starts[line]);
    if (line + 1 < starts.length) starts[line + 1] = end + 1;
  }
  return { starts, maxLength };
}

/** Reads the output of JSON.stringify with an indent */
export function indexJsonLines(text: string): JsonLines {
  const count = countLines(text);
  const starts = new Uint32Array(count);
  const ends = new Uint32Array(count);
  const counts = new Uint32Array(count);
  const parents = new Uint32Array(count);
  const open: number[] = [];
  let maxLength = 0;
  let start = 0;
  for (let line = 0; line < count; line++) {
    const newline = text.indexOf('\n', start);
    const end = newline === -1 ? text.length : newline;
    starts[line] = start;
    maxLength = Math.max(maxLength, end - start);

    // Strings end with a quote, so a bracket at the end is never part of one
    const last = text.charCodeAt(end - 1) === COMMA ? end - 2 : end - 1;
    const code = text.charCodeAt(last);
    const isEmpty = OPENING.has(text.charCodeAt(last - 1));
    if (CLOSING.has(code) && !isEmpty) {
      ends[open.pop()!] = line;
    } else if (open.length > 0) {
      counts[open[open.length - 1]]++;
    }
    parents[line] = open.length > 0 ? open[open.length - 1] + 1 : 0;
    if (OPENING.has(code)) open.push(line);
    start = end + 1;
  }

  let indent = 2;
  if (count > 1) {
    indent = 0;
    while (text[starts[1] + indent] === ' ') indent++;
  }
  return { starts, ends, counts, parents, indent, maxLength };
}

export function getLineEnd(text: string, lineStarts: Uint32Array, line: number): number {
  return line + 1 < lineStarts.length ? lineStarts[line + 1] - 1 : text.length;
}

export function getRowEnd(
  text: string,
  lineStarts: Uint32Array,
  rows: TextRows,
  row: number
): number {
  return row + 1 < rows.count && rows.lines[row + 1] === rows.lines[row]
    ? rows.starts[row + 1]
    : getLineEnd(text, lineStarts, rows.lines[row]);
}

/** Index of the last value that is not greater than the target, at least 0 */
export function findLast(sorted: ArrayLike<number>, target: number): number {
  let low = 0;
  let high = sorted.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (sorted[middle] <= target) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Fills whole display lines, so that a split long line has no gaps */
export function getRowLength(columns: number, maxLineLength: number): number {
  if (maxLineLength <= MAX_ROW_LENGTH || columns >= MAX_ROW_LENGTH) return MAX_ROW_LENGTH;
  return Math.floor(MAX_ROW_LENGTH / columns) * columns;
}

/**
 * Lists the rows to display. With `folding`, the content of closed brackets is left out.
 */
export function buildRows(
  text: string,
  lineStarts: Uint32Array,
  rowLength: number,
  folding?: { ends: Uint32Array; isOpen: (line: number, depth: number) => boolean }
): TextRows {
  // A row can be one character shorter, see below
  const capacity = lineStarts.length + Math.ceil(text.length / (rowLength - 1));
  const lines = new Uint32Array(capacity);
  const starts = new Uint32Array(capacity);
  let count = 0;
  let depth = 0;
  for (let line = 0; line < lineStarts.length; line++) {
    let start = lineStarts[line];
    lines[count] = line;
    starts[count++] = start;

    const end = getLineEnd(text, lineStarts, line);
    while (end - start > rowLength) {
      start += rowLength;
      // Keep both halves of characters such as emoji together
      const code = text.charCodeAt(start);
      if (code >= 0xdc00 && code <= 0xdfff) start--;
      lines[count] = line;
      starts[count++] = start;
    }

    if (!folding) continue;
    const closing = folding.ends[line];
    if (closing > 0) {
      if (folding.isOpen(line, depth)) depth++;
      else line = closing;
    } else if (depth > 0 && isClosingLine(text, end)) {
      depth--;
    }
  }
  return { count, lines: lines.subarray(0, count), starts: starts.subarray(0, count) };
}

/** Whether the line that ends here has only a closing bracket and perhaps a comma */
function isClosingLine(text: string, end: number): boolean {
  const last = text.charCodeAt(end - 1) === COMMA ? end - 2 : end - 1;
  return CLOSING.has(text.charCodeAt(last)) && !OPENING.has(text.charCodeAt(last - 1));
}

/** Number of brackets around a line */
export function getDepth({ parents }: JsonLines, line: number): number {
  let depth = 0;
  for (let parent = parents[line]; parent > 0; parent = parents[parent - 1]) depth++;
  return depth;
}

/** Offset after the closing quote of the string that starts here */
export function getStringEnd(text: string, start: number): number {
  let quote = text.indexOf('"', start + 1);
  for (;;) {
    let slashes = 0;
    while (text[quote - 1 - slashes] === '\\') slashes++;
    if (slashes % 2 === 0) return quote + 1;
    quote = text.indexOf('"', quote + 1);
  }
}

/** Key of a line with its quotes, or null for an item of an array */
function getKey(text: string, { starts, indent }: JsonLines, line: number, depth: number) {
  const start = starts[line] + depth * indent;
  if (text[start] !== '"') return null;
  const end = getStringEnd(text, start);
  return text[end] === ':' ? text.slice(start, end) : null;
}

function* listChildren({ ends }: JsonLines, line: number) {
  for (let child = line + 1; child < ends[line]; child = (ends[child] || child) + 1) yield child;
}

/**
 * Finds the brackets of an older version of a document in the current one by their keys and
 * positions, so that they stay as the user left them. Brackets that are gone are left out.
 */
export function translateLines(
  selected: Iterable<number>,
  from: { text: string; lines: JsonLines },
  to: { text: string; lines: JsonLines }
): Set<number> {
  const translated = new Set<number>();
  for (const line of selected) {
    const path: number[] = [line];
    for (let parent = from.lines.parents[line]; parent > 0; ) {
      path.unshift(parent - 1);
      parent = from.lines.parents[parent - 1];
    }
    let target: number | undefined = 0;
    for (let depth = 1; depth < path.length && target !== undefined; depth++) {
      const key = getKey(from.text, from.lines, path[depth], depth);
      let position = 0;
      if (key === null) {
        for (const child of listChildren(from.lines, path[depth - 1])) {
          if (child === path[depth]) break;
          position++;
        }
      }
      let found: number | undefined;
      for (const child of listChildren(to.lines, target)) {
        const childKey = getKey(to.text, to.lines, child, depth);
        if (childKey === key && (key !== null || position-- === 0)) {
          found = child;
          break;
        }
      }
      target = found;
    }
    if (target !== undefined && to.lines.ends[target] > 0) translated.add(target);
  }
  return translated;
}
