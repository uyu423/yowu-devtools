/** Compares two response bodies. Large ones are compared in a worker. */

import { indexJsonLines, type JsonLines } from '@/lib/jsonLines';
import { ExactNumber, parseJson, stringifyJson } from './json';

export interface DifferentField {
  path: string;
  /** Undefined if this side does not have the field */
  valueA: unknown;
  valueB: unknown;
}

/** A difference as the table shows it. A side that does not have the field has no text. */
export interface Difference {
  path: string;
  textA?: string;
  textB?: string;
}

/** A JSON body prepared for the tree */
export interface FormattedBody {
  text: string;
  lines: JsonLines;
  /** 1 for each line of `text` that differs from the other body */
  marks: Uint8Array;
}

export interface BodyComparison {
  isSame: boolean;
  differences: Difference[];
  /** Null for a body that is missing or not JSON */
  bodyA: FormattedBody | null;
  bodyB: FormattedBody | null;
}

/** Longer values are cut in the table; the bodies show all of them */
const MAX_VALUE_LENGTH = 1000;

/**
 * Path of a child. Keys that could be read as a path themselves are quoted,
 * so that "a.b" and b inside a stay apart.
 */
const joinPath = (path: string, key: string | number): string => {
  if (typeof key === 'number') return `${path}[${key}]`;
  if (key === '' || /[.[\]]/.test(key)) return `${path}[${JSON.stringify(key)}]`;
  return path ? `${path}.${key}` : key;
};

type Container = unknown[] | Record<string, unknown>;

const isContainer = (value: unknown): value is Container =>
  typeof value === 'object' && value !== null && !(value instanceof ExactNumber);

const isSameValue = (a: unknown, b: unknown) =>
  a === b || (a instanceof ExactNumber && a.equals(b));

/** Fields with different values. The order of keys does not count, that of arrays does. */
export function findDifferentFields(a: unknown, b: unknown): DifferentField[] {
  const fields: DifferentField[] = [];

  const compare = (valueA: unknown, valueB: unknown, path: string) => {
    if (
      !isContainer(valueA) ||
      !isContainer(valueB) ||
      Array.isArray(valueA) !== Array.isArray(valueB)
    ) {
      if (!isSameValue(valueA, valueB)) {
        fields.push({ path: path || '(root)', valueA, valueB });
      }
      return;
    }
    if (Array.isArray(valueA) && Array.isArray(valueB)) {
      const length = Math.max(valueA.length, valueB.length);
      for (let index = 0; index < length; index++) {
        compare(valueA[index], valueB[index], joinPath(path, index));
      }
      return;
    }
    const objectA = valueA as Record<string, unknown>;
    const objectB = valueB as Record<string, unknown>;
    // Own keys only: "constructor" is not in every object
    const read = (object: Record<string, unknown>, key: string) =>
      Object.hasOwn(object, key) ? object[key] : undefined;
    for (const key of new Set([...Object.keys(objectA), ...Object.keys(objectB)])) {
      compare(read(objectA, key), read(objectB, key), joinPath(path, key));
    }
  };

  compare(a, b, '');
  return fields;
}

/** Text of a value in the table of differences */
export const formatDiffValue = (value: unknown): string =>
  typeof value === 'string' ? `"${value}"` : stringifyJson(value);

const toCellText = (value: unknown): string | undefined => {
  if (value === undefined) return undefined;
  const text = formatDiffValue(value);
  return text.length > MAX_VALUE_LENGTH
    ? `${text.slice(0, MAX_VALUE_LENGTH)}…`
    : text;
};

/** Marks the lines of the fields with these paths, with everything inside of them */
function markLines(value: unknown, paths: Set<string>, lineCount: number): Uint8Array {
  const marks = new Uint8Array(lineCount);
  let line = 0;
  // Goes through the value in the order of its formatted text
  const visit = (item: unknown, path: string, isInside: boolean) => {
    const isMarked = isInside || paths.has(path);
    if (isMarked) marks[line] = 1;
    line++;
    if (!isContainer(item)) return;
    const children = Object.entries(item);
    if (children.length === 0) return;
    const isArray = Array.isArray(item);
    children.forEach(([key, child], index) =>
      visit(child, joinPath(path, isArray ? index : key), isMarked)
    );
    // The closing bracket
    if (isMarked) marks[line] = 1;
    line++;
  };
  if (paths.size > 0) visit(value, '', false);
  return marks;
}

const formatBody = (value: unknown, paths: Set<string>): FormattedBody => {
  const text = stringifyJson(value, 2);
  const lines = indexJsonLines(text);
  return { text, lines, marks: markLines(value, paths, lines.starts.length) };
};

/** Undefined if the body is missing or not JSON */
const readJson = (body: string | null): unknown => {
  if (body === null) return undefined;
  try {
    return parseJson(body);
  } catch {
    return undefined;
  }
};

/** @param a, b Bodies as received, or null for a request without an answer */
export function compareBodies(a: string | null, b: string | null): BodyComparison {
  const jsonA = readJson(a);
  const jsonB = readJson(b);
  const areBothJson = jsonA !== undefined && jsonB !== undefined;

  let fields: DifferentField[] = [];
  if (areBothJson) {
    fields = findDifferentFields(jsonA, jsonB);
  } else if (a !== null && b !== null && a !== b) {
    fields = [{ path: '(raw)', valueA: a, valueB: b }];
  }
  const paths = new Set(areBothJson ? fields.map(({ path }) => path) : []);

  return {
    isSame: a !== null && b !== null && fields.length === 0,
    differences: fields.map(({ path, valueA, valueB }) => ({
      path,
      textA: toCellText(valueA),
      textB: toCellText(valueB),
    })),
    bodyA: jsonA === undefined ? null : formatBody(jsonA, paths),
    bodyB: jsonB === undefined ? null : formatBody(jsonB, paths),
  };
}
