import { describe, expect, it } from 'vitest';
import type { ResponseSide } from '../types';
import {
  compareResponses,
  deepEqualIgnoringKeyOrder,
  findDifferentFields,
  formatDiffValue,
  getDifferentFieldPaths,
} from '.';

const side = (body: string | null, status: number | null = 200): ResponseSide => {
  let parsedJson: unknown;
  try {
    parsedJson = body === null ? undefined : JSON.parse(body);
  } catch {
    parsedJson = undefined;
  }
  return {
    ok: status === 200,
    status,
    elapsedMs: 1,
    sizeBytes: body?.length ?? null,
    headers: {},
    rawBody: body,
    parsedJson,
  };
};

describe('deepEqualIgnoringKeyOrder', () => {
  it('treats objects with reordered keys as equal at every depth', () => {
    expect(
      deepEqualIgnoringKeyOrder(
        { a: 1, b: { c: [{ x: 1, y: 2 }], d: null } },
        { b: { d: null, c: [{ y: 2, x: 1 }] }, a: 1 }
      )
    ).toBe(true);
  });

  it.each([
    ['array order', [1, 2], [2, 1]],
    ['array length', [1], [1, 1]],
    ['null and an empty object', null, {}],
    ['an object and null', {}, null],
    ['an empty array and an empty object', [], {}],
    ['a number and its string form', 1, '1'],
    ['different primitives', 'a', 'b'],
    ['a null value and a missing key', { a: null }, {}],
    ['same key count but different keys', { a: 1 }, { b: 1 }],
    ['a deep value', { a: [{ b: 1 }] }, { a: [{ b: 2 }] }],
  ])('distinguishes %s', (_name, a, b) => {
    expect(deepEqualIgnoringKeyOrder(a, b)).toBe(false);
    expect(deepEqualIgnoringKeyOrder(b, a)).toBe(false);
  });
});

describe('findDifferentFields', () => {
  it('returns nothing when only the key order differs', () => {
    expect(findDifferentFields({ a: 1, b: 2 }, { b: 2, a: 1 })).toEqual([]);
  });

  it('reports only the changed leaf of a nested document', () => {
    const a = { user: { id: 7, roles: [{ name: 'admin' }, { name: 'dev' }] }, ok: true };
    const b = { ok: true, user: { roles: [{ name: 'admin' }, { name: 'ops' }], id: 7 } };
    expect(findDifferentFields(a, b)).toEqual([
      { path: 'user.roles[1].name', valueA: 'dev', valueB: 'ops' },
    ]);
  });

  it('reports keys that exist on one side only', () => {
    const result = findDifferentFields({ same: 0, left: 1 }, { same: 0, right: 2 });
    expect(result).toHaveLength(2);
    expect(result).toContainEqual({ path: 'left', valueA: 1, valueB: undefined });
    expect(result).toContainEqual({ path: 'right', valueA: undefined, valueB: 2 });
  });

  it('keeps null apart from a missing key', () => {
    expect(findDifferentFields({ a: null }, {})).toEqual([
      { path: 'a', valueA: null, valueB: undefined },
    ]);
    expect(findDifferentFields({ a: null }, { a: { b: 1 } })).toEqual([
      { path: 'a', valueA: null, valueB: { b: 1 } },
    ]);
  });

  it('reports the extra items of the longer array on either side', () => {
    expect(findDifferentFields([1, 2, 3], [1])).toEqual([
      { path: '[1]', valueA: 2, valueB: undefined },
      { path: '[2]', valueA: 3, valueB: undefined },
    ]);
    expect(findDifferentFields({ list: [] }, { list: ['x'] })).toEqual([
      { path: 'list[0]', valueA: undefined, valueB: 'x' },
    ]);
  });

  it('reports a changed type as one difference', () => {
    expect(findDifferentFields({ id: 1 }, { id: '1' })).toEqual([
      { path: 'id', valueA: 1, valueB: '1' },
    ]);
  });

  it('names the root when the documents are different primitives', () => {
    expect(findDifferentFields(true, false)).toEqual([
      { path: '(root)', valueA: true, valueB: false },
    ]);
  });
});

describe('compareResponses', () => {
  it('needs both responses', () => {
    expect(compareResponses(null, side('{}'))).toBeNull();
    expect(compareResponses(side('{}'), null)).toBeNull();
  });

  it('calls reordered and reformatted JSON identical', () => {
    expect(
      compareResponses(side('{"a":1,"b":[true]}'), side('{ "b": [ true ], "a": 1 }'))
    ).toEqual({
      isSame: true,
      statusSame: true,
      bodySame: true,
      statusA: 200,
      statusB: 200,
      differentFields: [],
    });
  });

  it('is different when only the status differs', () => {
    expect(compareResponses(side('{}', 200), side('{}', 404))).toMatchObject({
      isSame: false,
      statusSame: false,
      bodySame: true,
      statusA: 200,
      statusB: 404,
      differentFields: [],
    });
  });

  it('lists the differing JSON fields', () => {
    expect(compareResponses(side('{"v":1}'), side('{"v":2}'))).toMatchObject({
      isSame: false,
      statusSame: true,
      bodySame: false,
      differentFields: [{ path: 'v', valueA: 1, valueB: 2 }],
    });
  });

  it('compares a JSON null body as a real value', () => {
    expect(compareResponses(side('null'), side('null'))?.isSame).toBe(true);
    expect(compareResponses(side('null'), side('0'))?.differentFields).toEqual([
      { path: '(root)', valueA: null, valueB: 0 },
    ]);
  });

  it('compares the text when a body is not JSON', () => {
    expect(compareResponses(side('plain'), side('plain'))?.isSame).toBe(true);
    expect(compareResponses(side('<p>'), side('{"a":1}'))?.differentFields).toEqual([
      { path: '(raw)', valueA: '<p>', valueB: '{"a":1}' },
    ]);
  });

  it('is different when one side has no body because the request failed', () => {
    expect(compareResponses(side('{}'), side(null, null))).toMatchObject({
      isSame: false,
      statusSame: false,
      bodySame: false,
      differentFields: [],
    });
  });
});

describe('getDifferentFieldPaths', () => {
  it('collects each path once', () => {
    const field = (path: string) => ({ path, valueA: 1, valueB: 2 });
    expect(getDifferentFieldPaths([field('a.b'), field('c[0]'), field('a.b')])).toEqual(
      new Set(['a.b', 'c[0]'])
    );
  });
});

describe('formatDiffValue', () => {
  it.each([
    [undefined, '(missing)'],
    [null, 'null'],
    ['text', '"text"'],
    ['', '""'],
    [0, '0'],
    [false, 'false'],
    [{ a: [1, null] }, '{"a":[1,null]}'],
  ])('shows %j as %s', (value, text) => {
    expect(formatDiffValue(value)).toBe(text);
  });
});
