/**
 * Syntax that the tool explains. The names are parts of keys in the locale files:
 * `tool.regex.spec<Category>` and `tool.regex.pattern<Feature>Name`.
 */
const SYNTAX: Record<string, Record<string, RegExp>> = {
  CharacterClasses: {
    Digit: /\\d/,
    NonDigit: /\\D/,
    WordChar: /\\w/,
    NonWordChar: /\\W/,
    Whitespace: /\\s/,
    NonWhitespace: /\\S/,
    DotEscaped: /\\./,
    Newline: /\\n/,
    Tab: /\\t/,
    CarriageReturn: /\\r/,
  },
  Quantifiers: {
    ZeroOrMore: /\*/,
    OneOrMore: /\+/,
    ZeroOrOne: /\?/,
    ExactlyN: /\{[0-9]+\}/,
    NOrMore: /\{[0-9]+,\}/,
    BetweenNM: /\{[0-9]+,[0-9]+\}/,
    LazyZeroOrMore: /\*\?/,
    LazyOneOrMore: /\+\?/,
    LazyZeroOrOne: /\?\?/,
  },
  // Not after a backslash and not inside a character class
  Anchors: {
    StartOfString: /^(?:[^\\[]|\\.|\[(?:[^\]\\]|\\.)*\])*?\^/,
    EndOfString: /^(?:[^\\[]|\\.|\[(?:[^\]\\]|\\.)*\])*?\$/,
    WordBoundary: /\\b/,
    NonWordBoundary: /\\B/,
  },
  Groups: {
    CapturingGroup: /\([^?]/,
    NonCapturingGroup: /\(\?:/,
    NamedCapturingGroup: /\(\?<[a-zA-Z_][a-zA-Z0-9_]*>/,
    PositiveLookahead: /\(\?=/,
    NegativeLookahead: /\(\?!/,
    PositiveLookbehind: /\(\?<=/,
    NegativeLookbehind: /\(\?<!/,
    Backreference: /\\[0-9]+/,
    NamedBackreference: /\\k<[a-zA-Z_][a-zA-Z0-9_]*>/,
  },
  CharacterSets: {
    CharacterClass: /\[[^\]]+\]/,
    NegatedCharacterClass: /\[\^[^\]]+\]/,
    CharacterRange: /\[[^\]]*-[^\]]*\]/,
  },
  Unicode: {
    UnicodeEscape: /\\u[0-9A-Fa-f]{4}/,
    UnicodeCodePoint: /\\u\{[0-9A-Fa-f]+\}/,
    UnicodeProperty: /\\p\{[^}]+\}/,
    NegatedUnicodeProperty: /\\P\{[^}]+\}/,
  },
};

const FLAG_FEATURES: Record<string, string> = {
  g: 'GlobalFlag',
  i: 'CaseInsensitiveFlag',
  m: 'MultilineFlag',
  s: 'DotAllFlag',
  u: 'UnicodeFlag',
  y: 'StickyFlag',
  d: 'HasIndicesFlag',
  v: 'UnicodeSetsFlag',
};

export interface FeatureGroup {
  category: string;
  features: string[];
}

/**
 * Runs in the worker as well: some of these expressions need cubic time for a
 * long pattern such as "[-[-[-".
 */
export function findFeatures(pattern: string, flags: string): FeatureGroup[] {
  if (!pattern.trim()) return [];
  const groups = Object.entries(SYNTAX).map(([category, syntax]) => ({
    category,
    features: Object.keys(syntax).filter((name) => syntax[name].test(pattern)),
  }));
  groups.push({
    category: 'Flags',
    features: [...flags].map((flag) => FLAG_FEATURES[flag]),
  });
  return groups.filter(({ features }) => features.length > 0);
}
