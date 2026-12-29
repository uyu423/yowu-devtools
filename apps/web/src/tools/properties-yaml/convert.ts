// Runs in a worker. Import only types from here in the page.
import { parseYaml } from './fromYaml';
import { parseProperties, writeProperties } from './properties';
import { splitKey, writeYaml } from './toYaml';
import {
  ConvertError,
  type ConvertErrorCode,
  type Entry,
  type PropertiesDocument,
  type Warning,
} from './types';

export type Direction = 'properties2yaml' | 'yaml2properties';

export interface Conversion {
  source: string;
  direction: Direction;
  /** Only for YAML */
  indent: 2 | 4;
  /** Write other letters than ASCII in keys and values as \uXXXX, only for properties */
  asciiOnly: boolean;
}

export interface ConversionResult {
  output: string;
  warnings: Warning[];
  problem?: { code: ConvertErrorCode; line: number; detail?: string };
}

/** Names that Spring accepts, but cannot bind as one might expect */
export function checkNames(entries: Entry[]): Warning[] {
  const warnings: Warning[] = [];
  const names = new Set(entries.map(({ key }) => key));
  const reported = new Set<string>();
  /** Parts below each name: indexes of lists and others */
  const groups = new Map<
    string,
    { line: number; indexes: Set<number>; hasOther: boolean }
  >();
  for (const { key, line } of entries) {
    const parts = splitKey(key);
    let parent = '';
    parts.forEach((part) => {
      if (parent) {
        if (names.has(parent) && !reported.has(parent)) {
          reported.add(parent);
          warnings.push({ code: 'valueAndParent', line, key: parent });
        }
        const group = groups.get(parent) ?? {
          line,
          indexes: new Set(),
          hasOther: false,
        };
        const index = /^\[(0|[1-9]\d*)\]$/.exec(part)?.[1];
        if (index === undefined) group.hasOther = true;
        else group.indexes.add(Number(index));
        groups.set(parent, group);
      }
      parent += parent && !part.startsWith('[') ? `.${part}` : part;
    });
  }
  for (const [key, { line, indexes, hasOther }] of groups) {
    if (!indexes.size) continue;
    if (hasOther) {
      warnings.push({ code: 'mixedList', line, key });
    } else if (![...indexes.keys()].every((_, index) => indexes.has(index))) {
      warnings.push({ code: 'listGap', line, key });
    }
  }
  return warnings;
}

const isAboutFile = ({ code }: Warning) =>
  code === 'inputNotAscii' || code === 'outputNotAscii';

export function convert(conversion: Conversion): ConversionResult {
  const { source, direction, indent, asciiOnly } = conversion;
  let parsed: { documents: PropertiesDocument[]; warnings: Warning[] };
  try {
    parsed =
      direction === 'properties2yaml'
        ? parseProperties(source)
        : parseYaml(source);
  } catch (error) {
    if (!(error instanceof ConvertError)) throw error;
    const { code, line, detail } = error;
    return { output: '', warnings: [], problem: { code, line, detail } };
  }
  const { documents } = parsed;
  const written =
    direction === 'properties2yaml'
      ? { output: writeYaml(documents, indent), warnings: [] }
      : writeProperties(documents, asciiOnly);
  const warnings = [
    ...parsed.warnings,
    ...documents.flatMap(({ entries }) => checkNames(entries)),
    ...written.warnings,
  ]
    .sort((a, b) => a.line - b.line)
    // First, because it applies to the whole file and a long list is cut
    .sort((a, b) => Number(isAboutFile(b)) - Number(isAboutFile(a)));
  return { output: written.output, warnings };
}
