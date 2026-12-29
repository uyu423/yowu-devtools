import { describe, expect, it } from 'vitest';

// Names of Tailwind 3 that version 4 ignores or draws differently. Nothing else
// reports them: a class that does not exist is no error.
const OLD_CLASSES: [RegExp, string][] = [
  [/^!(?!important)/,'the "!" goes to the end: text-sm!'],
  [/^(rounded|shadow|blur|drop-shadow|backdrop-blur)$/, 'add the size: rounded-sm'],
  [/^rounded-(t|r|b|l|s|e|tl|tr|bl|br|ss|se|es|ee)$/, 'add the size: rounded-t-sm'],
  [/^ring$/, 'ring-3, it has 1px now'],
  [/^outline-none$/, 'outline-hidden'],
  [/^flex-(shrink|grow)/, 'shrink-* and grow-*'],
  [/^overflow-ellipsis$/, 'text-ellipsis'],
  [/^bg-gradient-to-/, 'bg-linear-to-*/srgb'],
  [/^(bg|text|border|divide|ring|placeholder)-opacity-/, 'bg-black/50'],
  [/^(animate-in|animate-out|fade-in|zoom-in)/, 'needs a plugin we do not have'],
  [/^text-\[([0-9]|1[01])px\]$/, 'text-xs, the smallest size'],
];

/** Last part of a class, without variants: "dark:hover:!p-2" -> "!p-2" */
const utilityOf = (name: string) => name.slice(name.lastIndexOf(':') + 1);

/** Problems in all strings that look like a list of classes */
function findOldClasses(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
  const strings = code.match(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g) ?? [];
  return strings
    .map((text) => text.slice(1, -1).split(/\s+/).filter(Boolean))
    // A single plain word such as 'shadow' may be anything
    .filter((names) => names.some((name) => /[a-z]-|:/.test(name)))
    .flat()
    .flatMap((name) =>
      OLD_CLASSES.filter(([old]) => old.test(utilityOf(name))).map(
        ([, hint]) => `${name} (${hint})`
      )
    );
}

describe('class names', () => {
  it('are those of Tailwind 4', () => {
    const files = import.meta.glob<string>(
      ['/src/**/*.tsx', '!/src/**/*.test.tsx', '!/src/i18n/**', '!/src/test/**'],
      { query: '?raw', import: 'default', eager: true }
    );
    expect(Object.keys(files).length).toBeGreaterThan(100);
    const found = Object.entries(files).flatMap(([file, source]) =>
      findOldClasses(source).map((problem) => `${file}: ${problem}`)
    );
    expect(found).toEqual([]);
  });

  it.each([
    ['className="p-2 rounded"', 'rounded'],
    ['className="p-2 hover:shadow"', 'hover:shadow'],
    ["cn('flex-shrink-0 w-4')", 'flex-shrink-0'],
    ["cn('dark:hover:!p-2 w-4')", 'dark:hover:!p-2'],
    ['className={`p-2 ${on} focus:outline-none`}', 'focus:outline-none'],
    ['className="bg-gradient-to-r from-blue-50"', 'bg-gradient-to-r'],
    ['className="text-[10px] p-1"', 'text-[10px]'],
  ])('are reported in %s', (source, name) => {
    expect(findOldClasses(source).map((text) => text.split(' ')[0])).toEqual([
      name,
    ]);
  });

  it.each([
    'className="rounded-sm shadow-xs outline-hidden shrink-0 p-2!"',
    "className=\"bg-linear-to-r/srgb text-[13px] ring-1\"",
    "const effect = 'shadow'",
    '// flex-shrink-0 rounded',
  ])('are accepted in %s', (source) => {
    expect(findOldClasses(source)).toEqual([]);
  });
});
