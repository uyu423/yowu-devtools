import DiffMatchPatch from 'diff-match-patch';
import type { Diff } from 'diff-match-patch';

export interface IgnoreOptions {
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
}

/** One piece of the character view, with the original text of each side */
export interface TextSegment {
  op: Diff[0];
  left: string;
  right: string;
}

export interface LineDiffEntry {
  type: 'same' | 'add' | 'remove';
  content: string;
  leftLineNum: number | null;
  rightLineNum: number | null;
}

export interface Hunk {
  startLeft: number;
  startRight: number;
  countLeft: number;
  countRight: number;
  lines: LineDiffEntry[];
}

/**
 * The text that is compared. All views use it, so they agree on what is equal.
 * Line breaks stay, so that lines can be compared too (like "diff -w").
 */
export function normalizeText(
  text: string,
  { ignoreWhitespace, ignoreCase }: IgnoreOptions
): string {
  let result = text;
  if (ignoreCase) {
    // "İ" is the only letter that gets longer, which would shift all positions
    result = result.replace(/İ/g, 'i').toLowerCase();
  }
  if (ignoreWhitespace) {
    result = result.replace(/[^\S\n]+/g, '');
  }
  return result;
}

export function diffCharacters(left: string, right: string): Diff[] {
  const dmp = new DiffMatchPatch();
  dmp.Diff_Timeout = 1;
  const diffs = dmp.diff_main(left, right);
  dmp.diff_cleanupSemantic(diffs);
  return diffs;
}

/** Reads the original text by the number of characters that were compared */
function createReader(text: string, ignoreWhitespace: boolean) {
  let position = 0;
  const isIgnored = () =>
    ignoreWhitespace && /[^\S\n]/.test(text.charAt(position));
  return {
    ignored() {
      const start = position;
      while (isIgnored()) position++;
      return text.slice(start, position);
    },
    compared(count: number) {
      const start = position;
      for (let rest = count; rest > 0 && position < text.length; position++) {
        if (!isIgnored()) rest--;
      }
      return text.slice(start, position);
    },
  };
}

/** Turns a diff of normalized texts into pieces of the original texts */
export function toOriginalSegments(
  diffs: Diff[],
  left: string,
  right: string,
  options: IgnoreOptions
): TextSegment[] {
  if (
    normalizeText(left, options) === left &&
    normalizeText(right, options) === right
  ) {
    return diffs.map(([op, text]) => ({
      op,
      left: op === 1 ? '' : text,
      right: op === -1 ? '' : text,
    }));
  }

  const leftReader = createReader(left, options.ignoreWhitespace);
  const rightReader = createReader(right, options.ignoreWhitespace);
  const segments: TextSegment[] = [];
  const push = (op: Diff[0], leftText: string, rightText: string) => {
    if (leftText || rightText) {
      segments.push({ op, left: leftText, right: rightText });
    }
  };
  for (const [op, text] of diffs) {
    push(0, leftReader.ignored(), rightReader.ignored());
    push(
      op,
      op === 1 ? '' : leftReader.compared(text.length),
      op === -1 ? '' : rightReader.compared(text.length)
    );
  }
  push(0, leftReader.ignored(), rightReader.ignored());
  return segments;
}

/** Compares lines by giving each different line its own character */
function diffLines(
  leftLines: string[],
  rightLines: string[],
  options: IgnoreOptions
): LineDiffEntry[] {
  const ids = new Map<string, number>();
  const encode = (lines: string[]) =>
    lines
      .map((line) => {
        const key = normalizeText(line, options);
        const id = ids.get(key) ?? ids.size;
        ids.set(key, id);
        return String.fromCharCode(id);
      })
      .join('');
  const left = encode(leftLines);
  const right = encode(rightLines);

  const dmp = new DiffMatchPatch();
  dmp.Diff_Timeout = 1;
  // With more different lines than character codes, show everything as replaced
  const diffs: Diff[] =
    ids.size > 0x10000
      ? [
          [-1, left],
          [1, right],
        ]
      : dmp.diff_main(left, right, false);

  const result: LineDiffEntry[] = [];
  let leftIdx = 0;
  let rightIdx = 0;
  for (const [op, { length }] of diffs) {
    for (let i = 0; i < length; i++) {
      result.push({
        type: op === 0 ? 'same' : op === 1 ? 'add' : 'remove',
        content: op === 1 ? rightLines[rightIdx] : leftLines[leftIdx],
        leftLineNum: op === 1 ? null : leftIdx + 1,
        rightLineNum: op === -1 ? null : rightIdx + 1,
      });
      if (op !== 1) leftIdx++;
      if (op !== -1) rightIdx++;
    }
  }
  return result;
}

/** An empty text has no lines; next to it, a final line break adds none */
function splitLines(text: string, other: string): string[] {
  if (!text) return [];
  const lines = text.split('\n');
  if (!other && text.endsWith('\n')) lines.pop();
  return lines;
}

/**
 * 라인 단위 diff 계산 (hunk view용)
 */
export function computeLineDiff(
  left: string,
  right: string,
  options: IgnoreOptions
): LineDiffEntry[] {
  return diffLines(splitLines(left, right), splitLines(right, left), options);
}

/**
 * 라인 diff를 hunk들로 그룹화
 */
export function groupIntoHunks(
  lineDiff: LineDiffEntry[],
  contextLines: number
): Hunk[] {
  if (lineDiff.length === 0) return [];

  // 변경된 라인들의 인덱스 찾기
  const changedIndices: number[] = [];
  lineDiff.forEach((line, idx) => {
    if (line.type !== 'same') {
      changedIndices.push(idx);
    }
  });

  if (changedIndices.length === 0) return [];

  // 변경 영역들을 그룹화 (context로 연결되는 영역들은 하나의 hunk로)
  const ranges: { start: number; end: number }[] = [];
  let currentRange: { start: number; end: number } | null = null;

  for (const idx of changedIndices) {
    const rangeStart = Math.max(0, idx - contextLines);
    const rangeEnd = Math.min(lineDiff.length - 1, idx + contextLines);

    if (currentRange === null) {
      currentRange = { start: rangeStart, end: rangeEnd };
    } else if (rangeStart <= currentRange.end + 1) {
      // 범위가 겹치거나 인접함
      currentRange.end = Math.max(currentRange.end, rangeEnd);
    } else {
      // 새로운 범위 시작
      ranges.push(currentRange);
      currentRange = { start: rangeStart, end: rangeEnd };
    }
  }
  if (currentRange) {
    ranges.push(currentRange);
  }

  // 각 범위를 hunk로 변환
  return ranges.map((range) => {
    const lines = lineDiff.slice(range.start, range.end + 1);

    // hunk의 시작 라인 번호 계산
    let startLeft = 1;
    let startRight = 1;
    for (let i = 0; i < range.start; i++) {
      const line = lineDiff[i];
      if (line.type === 'same' || line.type === 'remove') {
        startLeft++;
      }
      if (line.type === 'same' || line.type === 'add') {
        startRight++;
      }
    }

    // hunk의 라인 수 계산
    let countLeft = 0;
    let countRight = 0;
    for (const line of lines) {
      if (line.type === 'same' || line.type === 'remove') {
        countLeft++;
      }
      if (line.type === 'same' || line.type === 'add') {
        countRight++;
      }
    }

    return {
      // An empty side names the line before the change, as "diff -u" does
      startLeft: countLeft === 0 ? startLeft - 1 : startLeft,
      startRight: countRight === 0 ? startRight - 1 : startRight,
      countLeft,
      countRight,
      lines,
    };
  });
}

/** Both sides get the same name, which "git apply" needs */
const PATCH_FILE_NAME = 'text.txt';

/**
 * Unified diff that "patch" and "git apply" accept.
 * Lines keep their line break here, because a missing final one is a change.
 */
export function createUnifiedDiff(
  left: string,
  right: string,
  options: IgnoreOptions,
  contextLines: number
): string {
  const lines = (text: string) => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const hunks = groupIntoHunks(
    diffLines(lines(left), lines(right), options),
    contextLines
  );
  if (hunks.length === 0) return '';

  const signs = { same: ' ', add: '+', remove: '-' };
  const body = hunks.map((hunk) => {
    const header = `@@ -${hunk.startLeft},${hunk.countLeft} +${hunk.startRight},${hunk.countRight} @@\n`;
    const content = hunk.lines.map((line) => {
      const text = `${signs[line.type]}${line.content}`;
      return text.endsWith('\n')
        ? text
        : `${text}\n\\ No newline at end of file\n`;
    });
    return header + content.join('');
  });
  return `--- a/${PATCH_FILE_NAME}\n+++ b/${PATCH_FILE_NAME}\n${body.join('')}`;
}
