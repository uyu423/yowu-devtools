/**
 * JSON Comparison Utilities for API Response Diff
 */

import type { DifferentField, ComparisonResult, ResponseSide } from '../types';
import { ExactNumber, getResponseJson, stringifyJson } from './json';

/**
 * Deep equality check ignoring object key order
 * Arrays are compared by order
 */
export const deepEqualIgnoringKeyOrder = (a: unknown, b: unknown): boolean => {
  // Same reference or both null/undefined
  if (a === b) return true;

  // Numbers that JavaScript cannot store
  if (a instanceof ExactNumber || b instanceof ExactNumber) {
    return a instanceof ExactNumber && a.equals(b);
  }

  // Type check
  if (typeof a !== typeof b) return false;

  // Handle null
  if (a === null || b === null) return a === b;

  // Primitives
  if (typeof a !== 'object') return a === b;

  // Arrays - order matters
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, index) => deepEqualIgnoringKeyOrder(item, b[index]));
  }

  // One is array, other is not
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  // Objects - key order doesn't matter
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;

  const keysA = Object.keys(objA).sort();
  const keysB = Object.keys(objB).sort();

  // Different number of keys
  if (keysA.length !== keysB.length) return false;

  // Check all keys exist and values match
  return keysA.every((key) => keysB.includes(key) && deepEqualIgnoringKeyOrder(objA[key], objB[key]));
};

/**
 * Path of a child. Keys that could be read as a path themselves are quoted,
 * so that "a.b" and b inside a stay apart.
 */
export const joinPath = (path: string, key: string | number): string => {
  if (typeof key === 'number') return `${path}[${key}]`;
  if (key === '' || /[.[\]]/.test(key)) return `${path}[${JSON.stringify(key)}]`;
  return path ? `${path}.${key}` : key;
};

/**
 * Find all fields that differ between two JSON objects
 * Returns array of paths with their values from both sides
 */
export const findDifferentFields = (
  a: unknown,
  b: unknown,
  path: string = ''
): DifferentField[] => {
  const differences: DifferentField[] = [];

  // Same value - no difference
  if (deepEqualIgnoringKeyOrder(a, b)) return differences;

  // Different types or one is null
  if (
    typeof a !== typeof b ||
    a === null ||
    b === null ||
    a instanceof ExactNumber ||
    b instanceof ExactNumber ||
    typeof a !== 'object' ||
    typeof b !== 'object'
  ) {
    differences.push({ path: path || '(root)', valueA: a, valueB: b });
    return differences;
  }

  // Arrays
  if (Array.isArray(a) && Array.isArray(b)) {
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      const itemPath = joinPath(path, i);
      if (i >= a.length) {
        differences.push({ path: itemPath, valueA: undefined, valueB: b[i] });
      } else if (i >= b.length) {
        differences.push({ path: itemPath, valueA: a[i], valueB: undefined });
      } else {
        differences.push(...findDifferentFields(a[i], b[i], itemPath));
      }
    }
    return differences;
  }

  // Objects
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const allKeys = new Set([...Object.keys(objA), ...Object.keys(objB)]);

  for (const key of allKeys) {
    const keyPath = joinPath(path, key);
    const hasA = Object.hasOwn(objA, key);
    const hasB = Object.hasOwn(objB, key);

    if (!hasA) {
      differences.push({ path: keyPath, valueA: undefined, valueB: objB[key] });
    } else if (!hasB) {
      differences.push({ path: keyPath, valueA: objA[key], valueB: undefined });
    } else {
      differences.push(...findDifferentFields(objA[key], objB[key], keyPath));
    }
  }

  return differences;
};

/**
 * Compare two API responses and return comparison result
 */
export const compareResponses = (
  responseA: ResponseSide | null,
  responseB: ResponseSide | null
): ComparisonResult | null => {
  // Both responses must exist
  if (!responseA || !responseB) {
    return null;
  }

  // Status comparison
  const statusSame = responseA.status === responseB.status;

  // Body comparison (only if both are valid JSON)
  let bodySame = false;
  let differentFields: DifferentField[] = [];

  const jsonA = getResponseJson(responseA);
  const jsonB = getResponseJson(responseB);

  if (jsonA !== undefined && jsonB !== undefined) {
    bodySame = deepEqualIgnoringKeyOrder(jsonA, jsonB);
    if (!bodySame) {
      differentFields = findDifferentFields(jsonA, jsonB);
    }
  } else if (responseA.rawBody !== null && responseB.rawBody !== null) {
    // Compare raw bodies if not JSON
    bodySame = responseA.rawBody === responseB.rawBody;
    if (!bodySame) {
      differentFields = [{ path: '(raw)', valueA: responseA.rawBody, valueB: responseB.rawBody }];
    }
  }

  return {
    isSame: statusSame && bodySame,
    statusSame,
    bodySame,
    statusA: responseA.status,
    statusB: responseB.status,
    differentFields,
  };
};

/**
 * Get set of different field paths for highlighting in JSON viewer
 */
export const getDifferentFieldPaths = (differentFields: DifferentField[]): Set<string> => {
  const paths = new Set<string>();
  differentFields.forEach((field) => {
    paths.add(field.path);
  });
  return paths;
};

/**
 * Format value for display in diff table
 */
export const formatDiffValue = (value: unknown): string => {
  if (value === undefined) return '(missing)';
  if (value === null) return 'null';
  if (typeof value === 'string') return `"${value}"`;
  if (typeof value === 'object' && !(value instanceof ExactNumber)) return stringifyJson(value);
  return String(value);
};
