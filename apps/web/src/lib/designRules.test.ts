import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ESLint, Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import design from '../../eslint-rules/design.js';
import { EXCEPTIONS } from '../../eslint-rules/exceptions.js';

const linter = new Linter();

/** Messages of one rule for a piece of code */
function lint(rule: string, code: string, allowed?: number) {
  return linter.verify(
    code,
    {
      files: ['**/*.tsx'],
      plugins: { design },
      languageOptions: {
        parser: tseslint.parser as Linter.Parser,
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
      rules: {
        [`design/${rule}`]:
          allowed === undefined ? 'error' : ['error', { allowed }],
      },
    },
    'example.tsx'
  );
}

const WRONG: Record<string, [code: string, findings: number][]> = {
  'no-palette-class': [
    ['<div className="p-2 text-gray-500" />', 1],
    ['<div className="bg-white dark:hover:text-black" />', 2],
    ['<div className={cn(isOn && "border-t-blue-600/50")} />', 1],
    ['const style = `ring-offset-red-50! ${extra}`;', 1],
    ['const tones = { error: "!fill-amber-800" };', 1],
    ['<div className="bg-[var(--color-gray-100)]" />', 1],
  ],
  'no-hex-color': [
    ['const color = "#fff";', 1],
    ['<div style={{ color: "#1F2937" }} />', 1],
    ['<div className="bg-[#2563eb80]" />', 1],
    ['const css = `border: 1px solid #000; color: ${a}`;', 1],
  ],
  'no-small-text': [
    ['<div className="text-[11px]" />', 1],
    ['<div className={cn("md:text-[0.7rem]/4")} />', 1],
    ['const small = "[font-size:10px]";', 1],
    ['<div style={{ fontSize: 10 }} />', 1],
    ['const theme = { fontSize: "11px" };', 1],
    ['<text fontSize={9} />', 1],
    ['<text fontSize="8px" />', 1],
    ['const css = `font-size: 11.5px;`;', 1],
  ],
  'no-raw-element': [
    ['<button type="button">Run</button>', 1],
    ['<select><option /></select>', 1],
  ],
  'no-fixed-overlay': [
    ['<div className="fixed inset-0 z-50" />', 1],
    ['<div className={cn("fixed", isOpen && "inset-0")} />', 1],
    ['<div className={`lg:fixed inset-0 ${extra}`} />', 1],
    ['const BACKDROP = "fixed inset-0";', 1],
  ],
  'no-static-click': [
    ['<div onClick={run} />', 1],
    ['<span className="cursor-pointer" onClick={run}>x</span>', 1],
    ['<li onClick={run} />', 1],
    ['<tr className="absolute inset-0" onClick={run} />', 1],
  ],
  'no-literal-text': [
    ['<p>Nothing found</p>', 1],
    ['<p>{count} items</p>', 1],
    ['<p>결과 없음</p>', 1],
    ['<p>{isOpen ? "Hide" : "Show"}</p>', 1],
    ['<p>{name || "Untitled"}</p>', 1],
    ['<p>{`Raw: ${value}`}</p>', 1],
    ['<input aria-label="Search" placeholder="Type here" />', 2],
    ['<img alt={"The logo"} title={isNew && "New"} />', 2],
    // Known words do not excuse the rest of a text
    ['<p>JSON file</p>', 1],
  ],
};

const RIGHT: Record<string, string[]> = {
  'no-palette-class': [
    '<div className="bg-surface text-foreground border-t-line ring-focus" />',
    '<div className="text-sm border-2 bg-transparent fill-current" />',
    'const help = "Use gray-500 for text";',
    '// text-gray-500\nconst a = 1;',
  ],
  'no-hex-color': [
    'const id = "#main-content";',
    'const issue = "Refs #64 and &#123;";',
    'const url = "https://example.com/#add";',
    'const style = { color: "var(--color-muted)" };',
  ],
  'no-small-text': [
    '<div className="text-xs text-[13px] text-[0.75rem]" />',
    '<div style={{ fontSize: 12 }} />',
    'const theme = { fontSize: "0.875rem", tabSize: 2 };',
    '<div className="w-[10px]" />',
  ],
  'no-raw-element': [
    '<Button onClick={run}>Run</Button>',
    '<Select options={options} />',
  ],
  'no-fixed-overlay': [
    '<div className="absolute inset-0" />',
    '<div className="fixed inset-x-0 bottom-0" />',
    'const classes = ["fixed", "inset-0"];',
  ],
  'no-static-click': [
    '<Button onClick={run} />',
    '<a href="/json/" onClick={run}>JSON</a>',
    '<div className="fixed inset-0 bg-black/50" onClick={close} />',
    '<div className={cn("fixed inset-0", extra)} onClick={close} />',
    '<div onKeyDown={run} />',
  ],
  'no-literal-text': [
    '<p>{t("common.copy")}</p>',
    '<p>{count} / {total} · 100%</p>',
    '<p>{formatted} B ({seconds}s) UTC</p>',
    '<span>JSON</span>',
    '<input placeholder="https://api.example.com" aria-label={t("a.b")} />',
    '<input placeholder={`https://api-${side}.example.com`} />',
    '<input placeholder="/api/v1/example" />',
    '<textarea placeholder=\'{"key": "value"}\' />',
    '<div className="flex" data-testid="list" role="status" />',
    '<p>{kind === "text" && <Text />}</p>',
  ],
};

describe.each(Object.keys(design.rules!))('design/%s', (rule) => {
  it.each(WRONG[rule])('reports %s', (code, findings) => {
    const messages = lint(rule, code);
    expect(messages.map((message) => message.ruleId)).toEqual(
      Array(findings).fill(`design/${rule}`)
    );
  });

  it.each(RIGHT[rule])('accepts %s', (code) => {
    expect(lint(rule, code)).toEqual([]);
  });
});

it('names what to use instead', () => {
  const messageOf = (rule: string) => lint(rule, WRONG[rule][0][0])[0].message;
  expect(messageOf('no-palette-class')).toContain('text-foreground, text-muted');
  expect(messageOf('no-hex-color')).toContain('var(--color-surface)');
  expect(messageOf('no-small-text')).toContain('text-xs');
  expect(messageOf('no-raw-element')).toContain('Button, IconButton');
  expect(messageOf('no-fixed-overlay')).toContain('Dialog');
  expect(messageOf('no-static-click')).toContain('Button or IconButton');
});

describe('a number of allowed findings', () => {
  const two = '<div className="bg-white text-black" />';

  it('accepts exactly that many', () => {
    expect(lint('no-palette-class', two, 2)).toEqual([]);
  });

  it('reports all findings if there are more', () => {
    expect(lint('no-palette-class', two, 1)).toHaveLength(2);
  });

  it.each([two, 'const a = 1;'])('fails if there are fewer, as in %s', (code) => {
    const [message, ...more] = lint('no-palette-class', code, 3);
    expect(more).toEqual([]);
    expect(message.message).toContain('Lower the number or delete the entry');
  });
});

describe('the list of exceptions', () => {
  const root = join(import.meta.dirname, '../..');

  it('names each file and rule once, both existing, with a reason', () => {
    for (const { file, rule, reason } of EXCEPTIONS) {
      expect(existsSync(join(root, file)), file).toBe(true);
      expect(Object.keys(design.rules!)).toContain(rule);
      expect(reason.length).toBeGreaterThan(10);
    }
    const keys = EXCEPTIONS.map(({ file, rule }) => `${file} ${rule}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  // Lower these numbers with the list. A higher one needs a good reason.
  it('does not grow', () => {
    expect(EXCEPTIONS.length).toBeLessThanOrEqual(9);
    expect(
      EXCEPTIONS.reduce((sum, { allowed }) => sum + allowed, 0)
    ).toBeLessThanOrEqual(20);
  });
});

/** Rules of eslint.config.js that report the code as if it were in `file` */
async function reported(file: string, code: string) {
  const root = join(import.meta.dirname, '../..');
  const [result] = await new ESLint({ cwd: root }).lintText(code, {
    filePath: join(root, file),
  });
  return result.messages
    .filter(({ ruleId }) => ruleId?.startsWith('design/'))
    .map(({ ruleId, severity }) => [ruleId!.slice('design/'.length), severity]);
}

describe('eslint.config.js', () => {
  const planted = `export const Planted = () => (
  <div onClick={() => {}}>
    <button className="fixed inset-0 bg-white text-[10px] text-[#000]" />
    Run it
  </div>
);
`;
  const ERROR = 2;

  it('reports every rule as an error in a tool', async () => {
    const found = await reported('src/tools/planted/Planted.tsx', planted);
    expect(found.sort()).toEqual(
      Object.keys(design.rules!)
        .sort()
        // The hex colour is inside a class name
        .map((rule) => [rule, ERROR])
    );
  });

  it('allows buttons and overlays in shared components', async () => {
    const found = await reported('src/components/ui/Planted.tsx', planted);
    expect(found.map(([rule]) => rule).sort()).toEqual([
      'no-hex-color',
      'no-literal-text',
      'no-palette-class',
      'no-small-text',
      'no-static-click',
    ]);
  });

  it('covers class names kept in .ts files', async () => {
    const code = "export const STYLE = 'fixed inset-0 text-gray-500';\n";
    const found = await reported('src/lib/planted.ts', code);
    expect(found.map(([rule]) => rule).sort()).toEqual([
      'no-fixed-overlay',
      'no-palette-class',
    ]);
  });

  it('leaves tests alone', async () => {
    expect(await reported('src/tools/planted/x.test.tsx', planted)).toEqual([]);
  });
});
