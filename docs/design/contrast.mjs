// Checks the WCAG 2 contrast of the colour tokens in DESIGN_SYSTEM.md.
// Run from the repository root: node docs/design/contrast.mjs
// apps/web/src/lib/designTokens.test.ts runs the same pairs with the values of
// index.css. contrast.d.mts has the types for it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const guide = readFileSync(join(import.meta.dirname, 'DESIGN_SYSTEM.md'), 'utf8');

// Rows of the token table: | `name` | `#light` | `#dark` | use |
export const tokens = {};
for (const [, name, light, dark] of guide.matchAll(
  /^\| `([a-z0-9-]+)` \| `(#[0-9a-f]{6})` \| `(#[0-9a-f]{6})` \|/gm
)) {
  tokens[name] = [light, dark];
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const TEXT = 4.5;
const SHAPE = 3; // borders of controls, focus rings, selected marks
const surfaces = ['canvas', 'surface', 'surface-muted', 'surface-hover', 'surface-selected'];
const neutral = surfaces.slice(0, 4);
const code = ['code-string', 'code-number', 'code-keyword'];

export const pairs = [
  ...['foreground', 'muted', 'link'].flatMap((t) => surfaces.map((s) => [t, s, TEXT])),
  ...neutral.map((s) => ['danger-text', s, TEXT]),
  ...['control', 'focus', 'accent'].flatMap((t) => surfaces.map((s) => [t, s, SHAPE])),
  ...['primary', 'primary-hover', 'danger', 'danger-hover'].map((s) => ['on-primary', s, TEXT]),
  ['on-accent', 'accent', TEXT],
  ['on-inverse', 'inverse', TEXT],
  ...['danger', 'success', 'warning', 'info'].flatMap((status) => [
    [`${status}-text`, `${status}-surface`, TEXT],
    [`${status}-text`, 'surface', TEXT],
    ['foreground', `${status}-surface`, TEXT],
    [`${status}-border`, `${status}-surface`, SHAPE],
    [`${status}-border`, 'surface', SHAPE],
  ]),
  ...code.flatMap((t) => ['surface', 'surface-muted'].map((s) => [t, s, TEXT])),
  ['foreground', 'match', TEXT],
  ['foreground', 'match-current', TEXT],
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['foreground', `mark-${n}`, TEXT]),
];

/** One line for each pair, "ok" at the start of those that pass. */
export const checkPairs = (values) =>
  pairs.map(([front, back, minimum]) => {
    if (!values[front] || !values[back]) return `MISSING ${front} / ${back}`;
    const [light, dark] = [0, 1].map((theme) => ratio(values[front][theme], values[back][theme]));
    const passed = light >= minimum && dark >= minimum;
    return `${passed ? 'ok  ' : 'FAIL'} ${front} on ${back}: ${light.toFixed(2)} / ${dark.toFixed(2)} (min ${minimum})`;
  });

// Not when a test imports this file
if (process.argv[1] === import.meta.filename) {
  const lines = checkPairs(tokens);
  const failures = lines.filter((line) => !line.startsWith('ok')).length;
  console.log(lines.join('\n'));
  console.log(`${lines.length} pairs, ${failures} failures`);
  process.exitCode = failures ? 1 : 0;
}
