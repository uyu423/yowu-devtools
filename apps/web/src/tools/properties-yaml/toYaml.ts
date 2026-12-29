import { isPlain, quote } from './scalars';
import type { Entry, PropertiesDocument } from './types';

/**
 * Splits a name into parts: a.b[0][x.y] is a, b, [0] and [x.y]. A name in
 * another form stays in one piece, because Spring would not put it together
 * again in the same way.
 */
export function splitKey(key: string): string[] {
  if (!/^[^.[\]]+(?:\.[^.[\]]+|\[[^[\]]+\])*$/.test(key)) return [key];
  return key.match(/\[[^[\]]+\]|[^.[\]]+/g)!;
}

export const joinKey = (parent: string, part: string) =>
  !parent || part.startsWith('[') ? parent + part : `${parent}.${part}`;

interface Node {
  entry?: Entry;
  children: Map<string, Node>;
}

function buildTree(entries: Entry[]): Node {
  const root: Node = { children: new Map() };
  for (const entry of entries) {
    let node = root;
    for (const part of splitKey(entry.key)) {
      let child = node.children.get(part);
      if (!child) {
        child = { children: new Map() };
        node.children.set(part, child);
      }
      node = child;
    }
    node.entry = entry;
  }
  return root;
}

type Member = [key: string, content: Entry | Node];

/**
 * Keys of a node in YAML. YAML has no place for the value of a parent, so
 * a=1 and a.b=2 become the keys "a" and "a.b", which have the same names.
 */
function getMembers(node: Node, prefix = ''): Member[] {
  return [...node.children].flatMap(([part, child]): Member[] => {
    const key = joinKey(prefix, part);
    if (!child.entry) return [[key, child]];
    return [[key, child.entry], ...getMembers(child, key)];
  });
}

/** Items of a list, if the names are exactly [0], [1], [2] ... */
function getItems(node: Node): (Entry | Node)[] | null {
  const items = [...node.children.keys()].map(
    (_, index) => node.children.get(`[${index}]`)
  );
  const isList = items.every(
    (item) => item && !(item.entry && item.children.size)
  );
  return isList ? items.map((item) => item!.entry ?? item!) : null;
}

const isEntry = (content: Entry | Node): content is Entry => 'value' in content;

// The line breaks of YAML 1.1 would end a comment
const writeComments = (comments: string[], indent: string) =>
  comments.map(
    (comment) =>
      `${indent}#${comment.replace(/[\p{Cc}\p{Zl}\p{Zp}\p{Surrogate}\ufeff\ufffe\uffff]/gu, ' ')}`.trimEnd()
  );

const write = (text: string, isKey = false) =>
  isPlain(text, isKey) ? text : quote(text);

/** Longer keys need the form "? key" */
const MAX_KEY = 1000;

function writeNode(
  node: Node,
  indent: string,
  step: string,
  isRoot = false
): string[] {
  // Spring expects a map at the top
  const items = isRoot ? null : getItems(node);
  if (items) {
    return items.flatMap((item) => {
      if (isEntry(item)) {
        return [
          ...writeComments(item.comments, indent),
          `${indent}- ${write(item.value)}`,
        ];
      }
      // The first key of the item moves up behind the dash
      const lines = writeNode(item, `${indent}  `, step);
      const first = lines.findIndex((line) => !/^ *#/.test(line));
      return lines.map((line, index) => {
        if (index < first) return line.slice(2);
        return index > first
          ? line
          : `${indent}- ${line.slice(indent.length + 2)}`;
      });
    });
  }
  return getMembers(node).flatMap(([key, content]) => {
    const name = write(key, true);
    const start = name.length > MAX_KEY ? `? ${name}\n${indent}:` : `${name}:`;
    return isEntry(content)
      ? [
          ...writeComments(content.comments, indent),
          `${indent}${start} ${write(content.value)}`,
        ]
      : [`${indent}${start}`, ...writeNode(content, indent + step, step)];
  });
}

export function writeYaml(
  documents: PropertiesDocument[],
  indent: 2 | 4
): string {
  return documents
    .map(({ entries, footer }) => {
      const lines = entries.length
        ? writeNode(buildTree(entries), '', ' '.repeat(indent), true)
        : [];
      return [...lines, ...writeComments(footer, ''), ''].join('\n');
    })
    .join('---\n');
}
