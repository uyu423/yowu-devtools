// Turns YAML into properties as Spring Boot does: YamlProcessor joins the keys,
// SnakeYAML decides what a value without quotes means.
import {
  isAlias,
  isMap,
  isScalar,
  isSeq,
  Lexer,
  LineCounter,
  parseAllDocuments,
  visit,
  type Alias,
  type Document,
  type Node,
  type YAMLMap,
} from 'yaml';
import { isDate, readFloatTag, readYaml11, readYaml12 } from './scalars';
import { joinKey } from './toYaml';
import {
  ConvertError,
  type Entry,
  type PropertiesDocument,
  type Warning,
} from './types';

/** Aliases that contain other aliases can grow without a limit */
const MAX_COPIES = 200_000;
const YAML_TAG = 'tag:yaml.org,2002:';

interface Comment {
  text: string;
  line: number;
  offset: number;
}

function findComments(source: string, lines: LineCounter): Comment[] {
  const comments: Comment[] = [];
  let offset = 0;
  let isText = false;
  for (const lexeme of new Lexer().lex(source)) {
    // Marks of the lexer, which are not in the source
    if (!isText && ['\x02', '\x18', '\x1f'].includes(lexeme)) {
      isText = lexeme === '\x1f';
      continue;
    }
    if (!isText && lexeme.startsWith('#')) {
      const { line } = lines.linePos(offset);
      comments.push({ text: lexeme.slice(1).trimEnd(), line, offset });
    }
    isText = false;
    offset += lexeme.length;
  }
  return comments;
}

/** The node that each alias stands for: the last one with its name so far */
function resolveAliases(document: Document): Map<Alias, Node> {
  const anchors = new Map<string, Node>();
  const targets = new Map<Alias, Node>();
  visit(document, {
    Node(_, node) {
      if (isAlias(node)) {
        const target = anchors.get(node.source);
        if (target) targets.set(node, target);
      } else if (node.anchor) {
        anchors.set(node.anchor, node as Node);
      }
    },
  });
  return targets;
}

function flattenDocument(
  document: Document,
  lines: LineCounter,
  warnings: Warning[]
): Entry[] {
  const entries = new Map<string, Entry>();
  const targets = resolveAliases(document);
  const lineOf = (node: Node | null, fallback: number) =>
    node?.range ? lines.linePos(node.range[0]).line : fallback;
  let copies = 0;
  const countCopy = (line: number) => {
    if (++copies > MAX_COPIES) throw new ConvertError('tooLarge', line);
  };

  function resolve(node: Alias, line: number, open: Node[]): Node {
    const target = targets.get(node);
    if (!target || open.includes(target)) {
      throw new ConvertError('badAlias', line, `*${node.source}`);
    }
    return target;
  }

  /** Text and the way it is read, by the tag or by the look of the value */
  function readScalar(node: Node | null, line: number) {
    if (!isScalar(node)) return readYaml11('');
    const text = String(node.value ?? '');
    const tag = node.tag;
    if (tag === '!' || tag === `${YAML_TAG}str`) {
      return { type: 'string' as const, text };
    }
    if (!tag) {
      return node.type === 'PLAIN' || node.type === undefined
        ? readYaml11(text)
        : { type: 'string' as const, text };
    }
    const name = tag.replace(YAML_TAG, '');
    const types: Record<string, string> = {
      int: 'integer',
      float: 'float',
      bool: 'boolean',
      null: 'null',
    };
    const scalar = name === 'float' ? readFloatTag(text) : readYaml11(text);
    if (!scalar || scalar.type !== types[name]) {
      throw new ConvertError('badTag', line, tag.replace(YAML_TAG, '!!'));
    }
    return scalar;
  }

  function add(key: string, value: string, line: number, endLine?: number) {
    // Different keys with the same name, such as "a.b: 1" and "a: {b: 2}"
    if (entries.has(key)) {
      warnings.push({ code: 'repeatedName', line, key });
      entries.delete(key);
    }
    entries.set(key, { key, value, line, endLine, comments: [] });
  }

  function addScalar(node: Node | null, path: string, line: number) {
    const { type, text } = readScalar(node, line);
    const hasTag = !!node?.tag;
    const source = isScalar(node) ? String(node.value ?? '') : '';
    if (isScalar(node) && node.type === 'PLAIN' && !hasTag && source) {
      const other = readYaml12(source);
      const warning = { line, key: path, value: source, read: text };
      if (other.type !== type || other.text !== text) {
        warnings.push({ ...warning, code: 'versionsDiffer', other: other.text });
      } else if (text !== source) {
        warnings.push({ ...warning, code: 'valueChanged' });
      } else if (isDate(source)) {
        warnings.push({ ...warning, code: 'date' });
      }
    }
    const isBlock = isScalar(node) && node.type?.startsWith('BLOCK');
    const endLine =
      node?.range && !isBlock ? lines.linePos(node.range[1]).line : undefined;
    add(path, type === 'null' ? '' : text, line, endLine);
  }

  /** Pairs of a map; the last of equal keys counts, and own keys win over << */
  function getPairs(map: YAMLMap, line: number, open: Node[]) {
    const pairs = new Map<string, { value: Node | null; line: number }>();
    /** Keys as SnakeYAML compares them: 1 and "[1]" differ, yes and true do not */
    const keys = new Set<string>();
    const merged = new Map<string, { value: Node | null; line: number }>();
    for (const pair of map.items) {
      let key = pair.key as Node | null;
      const keyLine = lineOf(key, line);
      if (isAlias(key)) key = resolve(key, keyLine, open);
      if (key && !isScalar(key)) throw new ConvertError('badKey', keyLine);
      const { type, text } = readScalar(key, keyLine);
      const value = pair.value as Node | null;
      if (type === 'null') throw new ConvertError('badKey', keyLine);
      if (type === 'merge') {
        warnings.push({ code: 'mergeExpanded', line: keyLine });
        for (const source of getMergeSources(value, keyLine, open)) {
          const inner = getPairs(source, keyLine, [...open, source]);
          for (const [name, item] of inner) {
            countCopy(keyLine);
            if (!merged.has(name)) merged.set(name, { ...item, line: keyLine });
          }
        }
        continue;
      }
      const name = type === 'string' ? text : `[${text}]`;
      if (type !== 'string') {
        const source = String((key as { value: unknown }).value);
        warnings.push({ code: 'keyRead', line: keyLine, key: source, read: name });
      }
      const identity = `${type} ${text}`;
      if (pairs.has(name)) {
        const code = keys.has(identity) ? 'duplicateKey' : 'repeatedName';
        warnings.push({ code, line: keyLine, key: name });
        pairs.delete(name);
      }
      keys.add(identity);
      pairs.set(name, { value, line: keyLine });
    }
    for (const name of pairs.keys()) merged.delete(name);
    return new Map([...merged, ...pairs]);
  }

  function getMergeSources(
    value: Node | null,
    line: number,
    open: Node[]
  ): YAMLMap[] {
    const node = isAlias(value) ? resolve(value, line, open) : value;
    if (isMap(node)) return [node];
    if (!isSeq(node)) throw new ConvertError('badAlias', line, '<<');
    return node.items.flatMap((item) =>
      getMergeSources(item as Node, line, [...open, node])
    );
  }

  /** @param inAlias - the lines of the node are elsewhere in the source */
  function flatten(
    node: Node | null,
    path: string,
    line: number,
    open: Node[],
    inAlias: boolean
  ) {
    if (inAlias) countCopy(line);
    if (isAlias(node)) {
      const target = resolve(node, line, open);
      warnings.push({
        code: 'aliasExpanded',
        line,
        key: path,
        value: `*${node.source}`,
      });
      flatten(target, path, line, open, true);
      return;
    }
    if (!isMap(node) && !isSeq(node)) {
      addScalar(node, path, line);
      return;
    }
    if (node.tag && !/^tag:yaml\.org,2002:(?:map|seq)$/.test(node.tag)) {
      const tag = node.tag.replace(YAML_TAG, '!!');
      throw new ConvertError('badTag', line, tag);
    }
    // Spring reads both as an empty value
    const addEmpty = (code: 'emptyList' | 'emptyMap') => {
      if (node === root) return;
      warnings.push({ code, line, key: path });
      add(path, '', line);
    };
    const inside = [...open, node as Node];
    if (isSeq(node)) {
      if (!node.items.length) addEmpty('emptyList');
      node.items.forEach((item, index) => {
        const child = item as Node | null;
        const childLine = inAlias ? line : lineOf(child, line);
        flatten(child, `${path}[${index}]`, childLine, inside, inAlias);
      });
      return;
    }
    const pairs = getPairs(node, line, inside);
    // Also a map with nothing but "<<: {}"
    if (!pairs.size) addEmpty('emptyMap');
    for (const [key, pair] of pairs) {
      const childLine = inAlias ? line : pair.line;
      flatten(pair.value, joinKey(path, key), childLine, inside, inAlias);
    }
  }

  const root = document.contents;
  const isEmpty = !root || (isScalar(root) && !root.value && !root.tag);
  if (isEmpty) return [];
  if (!isMap(root)) throw new ConvertError('rootNotMap', lineOf(root, 1));
  flatten(root, '', 1, [], false);
  return [...entries.values()];
}

export function parseYaml(source: string): {
  documents: PropertiesDocument[];
  warnings: Warning[];
} {
  const lines = new LineCounter();
  // With this schema every value stays text and is read above
  const parsed = parseAllDocuments(source, {
    schema: 'failsafe',
    uniqueKeys: false,
    logLevel: 'silent',
    prettyErrors: false,
    lineCounter: lines,
  });
  const list: Document[] = Array.isArray(parsed) ? parsed : [];
  const warnings: Warning[] = [];
  const documents = list.map((document) => {
    const [error] = document.errors;
    if (error) {
      const { line } = lines.linePos(error.pos[0]);
      throw new ConvertError('yamlSyntax', line, error.message);
    }
    const entries = flattenDocument(document as Document, lines, warnings);
    return { entries, footer: [] as string[] };
  });

  const comments = findComments(source, lines);
  if (comments.length && !documents.length) {
    documents.push({ entries: [], footer: [] });
  }
  // Comments and properties are both in the order of the source
  let index = 0;
  let position = 0;
  for (const { text, line, offset } of comments) {
    while (index + 1 < list.length && list[index + 1].range![0] <= offset) {
      index++;
      position = 0;
    }
    const { entries, footer } = documents[index];
    while (
      position < entries.length &&
      (entries[position].endLine ?? entries[position].line) < line
    ) {
      position++;
    }
    (entries[position]?.comments ?? footer).push(text);
  }
  return {
    documents: documents.filter(
      ({ entries, footer }) => entries.length || footer.length
    ),
    warnings,
  };
}
