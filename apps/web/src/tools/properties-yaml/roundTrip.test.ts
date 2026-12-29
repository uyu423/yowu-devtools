// Generated data in both directions. The `yaml` package, which the way from
// properties to YAML does not use, checks the meaning by YAML 1.1 and 1.2.
import { describe, expect, it } from 'vitest';
import { parseAllDocuments, stringify } from 'yaml';
import { convert } from './convert';
import { parseProperties } from './properties';

/** Repeatable random numbers (mulberry32) */
function createRandom(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = (limit: number) => Math.floor(next() * limit);
  return { below, pick: <T>(list: readonly T[]) => list[below(list.length)] };
}
type Random = ReturnType<typeof createRandom>;

const TRICKY = [
  '', ' ', ' a', 'a ', '0123', '-.5', '+.5', '1_000', 'yes', 'No', 'on', 'OFF', 'y', 'true', 'True', 'false',
  '1e3', '1.10', '1.5', '8080', '-7', '+1', '0x1F', '0b1', '0o7', '12:30:45', '1:30.5',
  '2026-01-02', '2026-01-02 03:04:05', 'null', '~', '.inf', '.nan', '# a', 'a #b', 'a#b', 'a: b',
  'a:', ':a', '- a', '-', '---', '...', '[a]', '{a: 1}', '*a', '&a', '!a', '!!int 1', '|', '>',
  '"a"', "it's", 'a\\b', 'a\nb', 'a\n', '\ta', 'a\t#', 'C:\\dir\\', '한글', '😀', '\u0085', '\u2028',
  '\ufeff', '\0', '\ud800', '${A:b}', '%a', '@a', '`a`', '=', '<<', 'a=b', ',', '99999999999999999999',
];
const CHARACTERS = [...'ab01 .:-_#=!\\"\'[]{}\n\t~é한'];
const text = (random: Random) =>
  random.below(3)
    ? random.pick(TRICKY)
    : Array.from({ length: random.below(8) }, () => random.pick(CHARACTERS)).join('');

const NAMES = ['a', 'b', 'c-d', 'E', 'f_g', '1', 'on', 'yes', '키', 'h i', '#j', 'null', 'k=l'];
const PARTS = [...NAMES.map((name) => `.${name}`), '[0]', '[0]', '[1]', '[2]', '[x.y]', '[/z]'];
const ODD_KEYS = ['', '.', 'a.', '.a', 'a..b', 'a[', 'a]b', 'a[]', 'a[0]b', '[0]', 'a.[0]', '- a', '<<', 'x: y'];

function propertyKey(random: Random): string {
  if (!random.below(12)) return random.pick(ODD_KEYS);
  let key = random.pick(NAMES);
  for (let i = random.below(4); i > 0; i--) key += random.pick(PARTS);
  return key;
}

const escapeAll = (value: string) =>
  value.replace(
    /[^a-z\d]/gi,
    (character) =>
      [...Array(character.length).keys()]
        .map((i) => `\\u${character.charCodeAt(i).toString(16).padStart(4, '0')}`)
        .join('')
  );

/** Properties by documents, sorted, because lists change the order */
const readProperties = (source: string) =>
  parseProperties(source).documents.map(({ entries }) =>
    entries.map(({ key, value }) => [key, value]).sort(compare)
  );
const compare = ([a]: string[], [b]: string[]) => (a < b ? -1 : 1);

/** YamlProcessor.buildFlattenedMap() of Spring for data without gaps */
function flatten(value: unknown, path = ''): [string, unknown][] {
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => flatten(item, `${path}[${i}]`));
  }
  if (value instanceof Map) {
    return [...value].flatMap(([key, item]) => {
      expect(key).toBeTypeOf('string');
      return flatten(
        item,
        !path || key.startsWith('[') ? path + key : `${path}.${key}`
      );
    });
  }
  return [[path, value]];
}

/** A number or boolean in YAML has to look like the text it came from */
function expectSame(actual: unknown, expected: string) {
  if (typeof actual === 'string') expect(actual).toBe(expected);
  else if (typeof actual === 'number') {
    expect(expected).toMatch(/^-?\d+\.\d+$/);
    expect(actual).toBe(Number(expected));
  } else {
    expect(['bigint', 'boolean']).toContain(typeof actual);
    expect(String(actual)).toBe(expected);
  }
}

const toYaml = (source: string, indent: 2 | 4 = 2) =>
  convert({ source, direction: 'properties2yaml', indent, asciiOnly: false });
const toProperties = (source: string, asciiOnly = true) =>
  convert({ source, direction: 'yaml2properties', indent: 2, asciiOnly });

describe('generated properties', () => {
  it.each([1, 5, 8])('mean the same in YAML and come back (seed %i)', (seed) => {
    const random = createRandom(seed);
    for (let run = 0; run < 100; run++) {
      const documents = Array.from({ length: 1 + random.below(3) }, () => {
        const entries = Array.from(
          { length: 1 + random.below(8) },
          () => [propertyKey(random), text(random)] as const
        );
        return new Map(entries);
      });
      const source = documents
        .map((entries) =>
          [...entries]
            .map(([key, value]) => `${escapeAll(key)}=${escapeAll(value)}\n`)
            .join('')
        )
        .join('#---\n');
      const expected = documents.map((entries) => [...entries].sort(compare));
      expect(readProperties(source)).toEqual(expected);

      const { output: yaml } = toYaml(source, random.pick([2, 4]));
      for (const version of ['1.1', '1.2'] as const) {
        const parsed = parseAllDocuments(yaml, { version, intAsBigInt: true });
        const flat = [...parsed].map((document) => {
          expect(document.errors, yaml).toEqual([]);
          return flatten(document.toJS({ mapAsMap: true })).sort(
            ([a], [b]) => (a < b ? -1 : 1)
          );
        });
        expect(flat.map((list) => list.map(([key]) => key))).toEqual(
          expected.map((list) => list.map(([key]) => key))
        );
        flat.flat().forEach(([, value], index) => {
          expectSame(value, expected.flat()[index][1]);
        });
      }

      const back = toProperties(yaml, !!random.below(2));
      expect(readProperties(back.output), yaml).toEqual(expected);
      expect(toYaml(back.output).output).toBe(toYaml(toProperties(yaml).output).output);
    }
  });
});

describe('generated YAML', () => {
  function data(random: Random, depth: number): unknown {
    const kind = depth ? random.below(4) : 3;
    if (kind === 0) {
      return Array.from({ length: 1 + random.below(3) }, () => data(random, depth - 1));
    }
    if (kind > 2) {
      return random.below(3)
        ? text(random)
        : random.pick([true, false, 0, 42, -7, 1.5, 8080]);
    }
    return map(random, depth);
  }
  const map = (random: Random, depth: number) =>
    new Map(
      Array.from({ length: 1 + random.below(4) }, () => [
        random.pick(NAMES),
        data(random, depth - 1),
      ])
    );

  it.each([101, 102, 103])('means the same in properties and is stable (seed %i)', (seed) => {
    const random = createRandom(seed);
    for (let run = 0; run < 100; run++) {
      const documents = Array.from({ length: 1 + random.below(2) }, () => map(random, 3));
      // Quotes everywhere: the generated texts must not depend on the version
      const source = documents
        .map((document) =>
          stringify(document, {
            defaultStringType: 'QUOTE_DOUBLE',
            defaultKeyType: 'QUOTE_DOUBLE',
            lineWidth: random.pick([0, 40]),
            collectionStyle: random.pick(['block', 'flow'] as const),
          })
        )
        .join('---\n');
      const { output, warnings, problem } = toProperties(source);
      expect(problem, source).toBeUndefined();
      expect(warnings, source).toEqual([]);
      // As Spring Boot reads the file, which the browser saves as UTF-8
      const asLatin1 = Buffer.from(output, 'utf8').toString('latin1');
      expect(readProperties(asLatin1)).toEqual(
        documents.map((document) =>
          flatten(document)
            .map(([key, value]) => [key, String(value)])
            .sort(compare)
        )
      );
      // Once in the form of this tool, nothing changes any more
      const yaml = toYaml(output).output;
      expect(toProperties(yaml).output).toBe(output);
      expect(toYaml(toProperties(yaml).output).output).toBe(yaml);
    }
  });
});
