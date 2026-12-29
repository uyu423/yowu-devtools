import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve as resolvePath } from 'node:path';
import { build, loadConfigFromFile } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Vitest unwraps the default export of a CommonJS package, the production build
 * does not (#65). So this runs the code as the real build settings bundle it.
 */
describe('CommonJS packages in the production bundle', () => {
  let outDir: string;
  let app: typeof import('@/test/commonJsPackages');

  beforeAll(async () => {
    // Vitest runs files in node_modules as they are and finds none outside the project
    outDir = mkdtempSync(resolvePath('node_modules/.test-bundle-'));
    const loaded = await loadConfigFromFile(
      { command: 'build', mode: 'production' },
      'vite.config.ts',
      undefined,
      'error'
    );
    const { build: options, define, resolve } = loaded!.config;
    await build({
      configFile: false,
      logLevel: 'error',
      // Without the plugins: they write the site files and the service worker
      define,
      resolve,
      publicDir: false,
      build: {
        ...options,
        outDir,
        minify: false,
        reportCompressedSize: false,
        rolldownOptions: {
          ...options?.rolldownOptions,
          input: 'src/test/commonJsPackages.ts',
          // Keeps the exports of the entry
          preserveEntrySignatures: 'allow-extension',
          output: {
            ...options?.rolldownOptions?.output,
            entryFileNames: 'entry.mjs',
            chunkFileNames: '[name].mjs',
          },
        },
      },
    });
    app = await import(/* @vite-ignore */ join(outDir, 'entry.mjs'));
  }, 60_000);

  afterAll(() => rmSync(outDir, { recursive: true, force: true }));

  it('shows a cron expression in Cron Parser (cron-parser, cronstrue)', () => {
    const { container, unmount } = app.renderCronTool();
    expect(container.textContent).toContain('Every 5 minutes');
    unmount();
  });

  it('calculates the runs of a Quartz schedule (cron-parser)', () => {
    const schedule = app.parseSchedule('0 0 12 * * ?'.split(' '), 'quartz');
    const from = new Date('2026-01-01T00:00:00Z');
    expect(app.getNextRuns(schedule, from, true, 2)).toEqual([
      new Date('2026-01-01T12:00:00Z'),
      new Date('2026-01-02T12:00:00Z'),
    ]);
  });

  it('compares texts (diff-match-patch)', () => {
    expect(
      app.diffCharacters('ab', 'ac').map(([op, text]) => [op, text])
    ).toEqual([
      [0, 'a'],
      [-1, 'b'],
      [1, 'c'],
    ]);
  });

  it('formats SQL (nearley in sql-formatter)', () => {
    expect(
      app.formatSql('select 1', {
        dialect: 'mysql',
        indent: '2',
        keywordCase: 'upper',
      })
    ).toBe('SELECT\n  1');
  });

  it('reads its own share links (lz-string)', () => {
    const hash = app.buildShareHash({ tool: 'cron', state: { a: 1 } });
    const payload = new URLSearchParams(hash.slice(1)).get('d')!;
    expect(app.decodeSharePayload(payload, 'cron')).toEqual({ a: 1 });
  });
});
