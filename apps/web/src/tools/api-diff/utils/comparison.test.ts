import { describe, expect, it } from 'vitest';
import { compareBodies, findDifferentFields, formatDiffValue } from './comparison';

describe('findDifferentFields', () => {
  it('treats objects with reordered keys as equal at every depth', () => {
    expect(
      findDifferentFields(
        { a: 1, b: { c: [{ x: 1, y: 2 }], d: null } },
        { b: { d: null, c: [{ y: 2, x: 1 }] }, a: 1 }
      )
    ).toEqual([]);
  });

  it.each([
    ['array order', [1, 2], [2, 1]],
    ['array length', [1], [1, 1]],
    ['null and an empty object', null, {}],
    ['an object and null', {}, null],
    ['an empty array and an empty object', [], {}],
    ['an array and an object with its indexes', [1], { 0: 1 }],
    ['a number and its string form', 1, '1'],
    ['different primitives', 'a', 'b'],
    ['a null value and a missing key', { a: null }, {}],
    ['same key count but different keys', { a: 1 }, { b: 1 }],
    ['a deep value', { a: [{ b: 1 }] }, { a: [{ b: 2 }] }],
  ])('distinguishes %s', (_name, a, b) => {
    expect(findDifferentFields(a, b)).not.toEqual([]);
    expect(findDifferentFields(b, a)).not.toEqual([]);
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

  it('lists more differences than a function can take as arguments', () => {
    const items = Array.from({ length: 200_000 }, (_item, index) => index);
    expect(findDifferentFields(items, [])).toHaveLength(200_000);
  });
});

describe('compareBodies', () => {
  it('calls reordered and reformatted JSON identical', () => {
    expect(
      compareBodies('{"a":1,"b":[true]}', '{ "b": [ true ], "a": 1 }')
    ).toMatchObject({ isSame: true, differences: [] });
  });

  it('lists the differing JSON fields as text', () => {
    expect(compareBodies('{"v":"x","n":null}', '{"v":[2]}')).toMatchObject({
      isSame: false,
      differences: [
        { path: 'v', textA: '"x"', textB: '[2]' },
        { path: 'n', textA: 'null', textB: undefined },
      ],
    });
  });

  it('tells large integers apart that round to the same number', () => {
    expect(
      compareBodies('{"id":9007199254740993}', '{"id":9007199254740992}').differences
    ).toEqual([{ path: 'id', textA: '9007199254740993', textB: '9007199254740992' }]);
  });

  it('calls the same large integer identical however it is written', () => {
    expect(compareBodies('[1e20]', '[100000000000000000000]').isSame).toBe(true);
    expect(compareBodies('[1e16]', '[10000000000000001]').isSame).toBe(false);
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
      const result = compareBodies(`{"v":${left}}`, `{"v":${right}}`);
      expect(result.isSame).toBe(false);
      expect(result.differences).toEqual([{ path: 'v', textA: left, textB: right }]);
    }
  });

  it.each([
    ['1e400', '10.0E399'],
    ['0.12345678901234567890', '1.234567890123456789e-1'],
    ['-0', '0'],
    ['0e400', '-0.0'],
  ])('calls %s and %s the same value', (a, b) => {
    expect(compareBodies(`[${a}]`, `[${b}]`).isSame).toBe(true);
  });

  it('compares a JSON null body as a real value', () => {
    expect(compareBodies('null', 'null').isSame).toBe(true);
    expect(compareBodies('null', '0').differences).toEqual([
      { path: '(root)', textA: 'null', textB: '0' },
    ]);
  });

  it('compares the text when a body is not JSON', () => {
    expect(compareBodies('plain', 'plain')).toEqual({
      isSame: true,
      differences: [],
      bodyA: null,
      bodyB: null,
    });
    expect(compareBodies('<p>', '{"a":1}').differences).toEqual([
      { path: '(raw)', textA: '"<p>"', textB: '"{"a":1}"' },
    ]);
  });

  it('is different when one side has no body because the request failed', () => {
    const result = compareBodies('{}', null);
    expect(result).toMatchObject({ isSame: false, differences: [], bodyB: null });
    expect(result.bodyA?.text).toBe('{}');
    expect(compareBodies(null, null).isSame).toBe(false);
  });

  it('cuts very long values in the list', () => {
    const [{ textA, textB }] = compareBodies('a'.repeat(5000), 'b').differences;
    expect(textA).toBe(`"${'a'.repeat(999)}…`);
    expect(textB).toBe('"b"');
  });

  /** Lines of a body that are marked as different */
  const marked = (a: string, b: string) => {
    const { bodyA, bodyB } = compareBodies(a, b);
    return [bodyA!, bodyB!].map(({ text, marks }) => {
      const lines = text.split('\n');
      expect(marks).toHaveLength(lines.length);
      return lines.filter((_line, index) => marks[index] === 1).map((line) => line.trim());
    });
  };

  it('marks the lines of the differences on both sides, in any key order', () => {
    expect(
      marked(
        '{"same":"x","user":{"name":"Kim"},"list":[10,20],"flag":false}',
        '{"flag":true,"list":[10],"user":{"name":"Lee"},"same":"x"}'
      )
    ).toEqual([
      ['"name": "Kim"', '20', '"flag": false'],
      ['"flag": true,', '"name": "Lee"'],
    ]);
  });

  it('marks everything inside of an object that only one side has', () => {
    expect(marked('{"a":{"b":[1,{}],"c":[]},"d":1}', '{"d":1}')).toEqual([
      ['"a": {', '"b": [', '1,', '{}', '],', '"c": []', '},'],
      [],
    ]);
  });

  it('marks a key with a dot without the nested field of the same name', () => {
    expect(marked('{"a.b":1,"a":{"b":2},"":3}', '{"a.b":9,"a":{"b":2},"":9}')).toEqual([
      ['"a.b": 1,', '"": 3'],
      ['"a.b": 9,', '"": 9'],
    ]);
  });

  it('marks differences inside a top-level array', () => {
    expect(marked('[{"id":"a"},null,[7]]', '[{"id":"x"},1,{}]')).toEqual([
      ['"id": "a"', 'null,', '[', '7', ']'],
      ['"id": "x"', '1,', '{}'],
    ]);
  });
});

describe('formatDiffValue', () => {
  it.each([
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
