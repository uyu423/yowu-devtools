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

  it.each(['constructor', 'toString', '__proto__'])(
    'reports a key named like an inherited property: %s',
    (key) => {
      const withKey = JSON.parse(`{"${key}":1}`);
      expect(findDifferentFields(withKey, {})).toEqual([
        { path: key, valueA: 1, valueB: undefined },
      ]);
      expect(findDifferentFields({}, withKey)).toEqual([
        { path: key, valueA: undefined, valueB: 1 },
      ]);
    }
  );

  it('gives keys that look like a path their own path', () => {
    const paths = (a: unknown, b: unknown) => findDifferentFields(a, b).map((f) => f.path);
    expect(paths({ 'a.b': 1, a: { b: 1 } }, { 'a.b': 2, a: { b: 2 } })).toEqual([
      '["a.b"]',
      'a.b',
    ]);
    expect(paths({ x: { '[0]': 1 } }, { x: { '[0]': 2 } })).toEqual(['x["[0]"]']);
    expect(paths({ 'a.b': [{ c: 1 }] }, { 'a.b': [{ c: 2 }] })).toEqual(['["a.b"][0].c']);
  });

  it('does not call an empty key the root', () => {
    expect(findDifferentFields({ '': 1 }, { '': 2 })).toEqual([
      { path: '[""]', valueA: 1, valueB: 2 },
    ]);
    expect(findDifferentFields({ '': { b: 1 } }, { '': { b: 2 } })[0].path).toBe('[""].b');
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

  it('tells large integers apart that round to the same number', () => {
    expect(
      compareResponses(side('{"id":9007199254740993}'), side('{"id":9007199254740992}'))
    ).toMatchObject({
      isSame: false,
      differentFields: [
        { path: 'id', valueA: 9007199254740993n, valueB: 9007199254740992n },
      ],
    });
  });

  it('calls the same large integer identical however it is written', () => {
    expect(compareResponses(side('[1e20]'), side('[100000000000000000000]'))?.isSame).toBe(true);
    expect(compareResponses(side('[1e16]'), side('[10000000000000001]'))?.isSame).toBe(false);
  });

  it.each([
    ['0.1234567890123456788', '0.1234567890123456789'],
    ['9007199254740993.5', '9007199254740993.25'],
    ['1e400', '1e500'],
    ['1e400', '-1e400'],
    ['1e-400', '0'],
    ['1e400', '{"source":"1e400"}'],
    ['1e400', '{}'],
  ])('tells %s from %s, which JavaScript rounds or could mix up', (a, b) => {
    for (const [left, right] of [
      [a, b],
      [b, a],
    ]) {
      const result = compareResponses(side(`{"v":${left}}`), side(`{"v":${right}}`))!;
      expect(result.isSame).toBe(false);
      expect(result.differentFields.map(({ path }) => path)).toEqual(['v']);
      expect(formatDiffValue(result.differentFields[0].valueA)).toBe(left);
      expect(formatDiffValue(result.differentFields[0].valueB)).toBe(right);
    }
  });

  it.each([
    ['1e400', '10.0E399'],
    ['0.12345678901234567890', '1.234567890123456789e-1'],
    ['-0', '0'],
    ['0e400', '-0.0'],
  ])('calls %s and %s the same value', (a, b) => {
    expect(compareResponses(side(`[${a}]`), side(`[${b}]`))?.isSame).toBe(true);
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
    [9007199254740993n, '9007199254740993'],
    [{ a: 9007199254740993n }, '{"a":9007199254740993}'],
  ])('shows %o as %s', (value, text) => {
    expect(formatDiffValue(value)).toBe(text);
  });
});
