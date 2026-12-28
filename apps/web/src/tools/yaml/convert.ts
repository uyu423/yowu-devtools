import YAML from 'yaml';

export interface YamlConversion {
  source: string;
  direction: 'yaml2json' | 'json2yaml';
  indent: 2 | 4;
}

/**
 * Converts between YAML and JSON. Integers a JavaScript number cannot hold
 * exactly travel as BigInt, so they keep every digit.
 */
export function convert({ source, direction, indent }: YamlConversion): string {
  return direction === 'yaml2json'
    ? stringifyJson(YAML.parse(source, { intAsBigInt: true }), indent)
    : YAML.stringify(parseJson(source), { indent });
}

/** Message of a conversion error, with its position when the parser knows it. */
export function describeError(error: unknown): string {
  const { message } = error as Error;
  const position = error instanceof YAML.YAMLParseError && error.linePos?.[0];
  return position ? `${message} (line ${position.line}, col ${position.col})` : message;
}

/** Marks strings that stand for a BigInt; random, so that no input contains it. */
const createMarker = () => `bigint-${Math.random().toString(36).slice(2)}:`;

/** JSON.stringify() that writes BigInt values as plain numbers. */
function stringifyJson(value: unknown, indent: number): string {
  const marker = createMarker();
  const json = JSON.stringify(
    value,
    (_key, item: unknown) => {
      if (typeof item !== 'bigint') return item;
      const number = Number(item);
      return Number.isSafeInteger(number) ? number : marker + item;
    },
    indent
  );
  return json.replace(new RegExp(`"${marker}(-?\\d+)"`, 'g'), '$1');
}

/** JSON.parse() that reads integers beyond the safe range as BigInt. */
function parseJson(source: string): unknown {
  const parsed: unknown = JSON.parse(source);
  // Number.MAX_SAFE_INTEGER has 16 digits
  if (!/\d{16}/.test(source)) return parsed;

  const marker = createMarker();
  let inString = false;
  const marked = source.replace(/\\.|"|-?\d[\d.eE+-]*/g, (token) => {
    if (token === '"') inString = !inString;
    const isUnsafeInteger =
      !inString && /^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token));
    return isUnsafeInteger ? `"${marker}${token}"` : token;
  });
  return JSON.parse(marked, (_key, item: unknown) =>
    typeof item === 'string' && item.startsWith(marker)
      ? BigInt(item.slice(marker.length))
      : item
  );
}
