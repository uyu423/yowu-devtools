// Checks the WCAG 2 contrast of the colour tokens in DESIGN_SYSTEM.md.
// Run from the repository root: node docs/design/contrast.mjs
import { readFileSync } from 'node:fs';

const guide = readFileSync(new URL('./DESIGN_SYSTEM.md', import.meta.url), 'utf8');

// Rows of the token table: | `name` | `#light` | `#dark` | use |
const tokens = {};
for (const [, name, light, dark] of guide.matchAll(
  /^\| `([a-z-]+)` \| `(#[0-9a-f]{6})` \| `(#[0-9a-f]{6})` \|/gm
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

const pairs = [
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
];

let failures = 0;
for (const [front, back, minimum] of pairs) {
  if (!tokens[front] || !tokens[back]) {
    failures += 1;
    console.log(`MISSING ${front} / ${back}`);
    continue;
  }
  const [light, dark] = [0, 1].map((theme) => ratio(tokens[front][theme], tokens[back][theme]));
  const passed = light >= minimum && dark >= minimum;
  if (!passed) failures += 1;
  console.log(
    `${passed ? 'ok  ' : 'FAIL'} ${front} on ${back}: ${light.toFixed(2)} / ${dark.toFixed(2)} (min ${minimum})`
  );
}

console.log(`${pairs.length} pairs, ${failures} failures`);
process.exitCode = failures ? 1 : 0;
