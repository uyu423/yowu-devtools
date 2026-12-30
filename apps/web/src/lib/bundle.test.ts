import { describe, expect, it, vi } from 'vitest';
import { blockStorage } from '@/test/brokenStorage';
import { parse } from '@/test/sitePages';
import { tools } from '@/tools';
import template from '../../index.html?raw';
import pageDates from '../../page-dates.json';
import {
  findNotPrecached,
  findOverLimit,
  getInitialFiles,
  getPageAssets,
  groupSharedModules,
  INITIAL_JS_LIMITS,
  type Chunk,
  type ModuleInfo,
  type PageAssets,
} from '../../bundle';
import { APP_SHELL, generateSiteFiles } from '../../site-files';
import { LOCALE_STORAGE_KEY, SUPPORTED_LOCALES } from './constants';
import { detectLocale } from './i18nUtils';

const LOCALES = SUPPORTED_LOCALES.map(({ code }) => code);

describe('first load of the source code', () => {
  const sources = import.meta.glob<string>('../**/*.{ts,tsx}', {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  // Paths of the glob start at src/lib: '../App.tsx', './utils.ts'
  const byPath = new Map(
    Object.entries(sources).map(([path, code]) => [
      path.startsWith('../') ? path.slice(3) : `lib/${path.slice(2)}`,
      code,
    ])
  );
  const STATIC_IMPORT =
    /^(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;

  function resolve(from: string, target: string) {
    const base = target.startsWith('@/')
      ? `/${target.slice(2)}`
      : new URL(target, `file:///${from}`).pathname;
    return ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
      .map((end) => `${base}${end}`.slice(1))
      .find((path) => byPath.has(path));
  }

  function reachableFrom(entry: string) {
    const found = new Set([entry]);
    for (const path of found) {
      for (const [, target] of byPath.get(path)!.matchAll(STATIC_IMPORT)) {
        if (!/^(@\/|\.)/.test(target)) continue;
        const file = resolve(path, target);
        if (file) found.add(file);
      }
    }
    return [...found];
  }

  it('contains no tool, no language and no code editor', () => {
    const shell = reachableFrom('main.tsx');
    // The search works: these are far away from main.tsx
    expect(shell).toEqual(
      expect.arrayContaining([
        'App.tsx',
        'tools/index.ts',
        'components/ui/Tooltip.tsx',
        'lib/chunkLoader.ts',
      ])
    );
    expect(
      shell.filter(
        (path) =>
          (path.startsWith('tools/') &&
            path !== 'tools/index.ts' &&
            path !== 'tools/categories.ts') ||
          (path.startsWith('i18n/') && path !== 'i18n/pageNames.ts')
      )
    ).toEqual([]);
    // Only a list of IDs, so it cannot bring a tool with it
    expect(reachableFrom('tools/categories.ts')).toEqual([
      'tools/categories.ts',
    ]);
    expect(byPath.get('tools/categories.ts')).not.toMatch(/^import\b/m);
    expect(
      shell.filter((path) => /codemirror/.test(byPath.get(path)!))
    ).toEqual([]);
    // The same search does find the editor where it is used
    expect(
      reachableFrom('tools/json/index.tsx').filter((path) =>
        /@uiw\/react-codemirror/.test(byPath.get(path)!)
      )
    ).not.toEqual([]);
  });

  // From three tools on, a component is loaded with every tool. JsonTreeView is, since
  // it has replaced a package in jwt-decoder: check the size before adding another one.
  it.each([
    [
      'components/common/JsonTreeView.tsx',
      ['json', 'jwt-decoder', 'api-tester', 'api-diff'],
    ],
    [
      'components/common/LargeTextView.tsx',
      ['json', 'api-tester', 'api-diff'],
    ],
    ['tools/json/components/SearchBar.tsx', ['json']],
  ])('loads %s only for %j', (path, expected) => {
    const users = tools
      .map(({ id }) => id)
      .filter((id) => reachableFrom(`tools/${id}/index.tsx`).includes(path));
    expect(users).toEqual(expected);
  });

  it('loads each tool from its own folder', () => {
    const code = byPath.get('tools/index.ts')!;
    expect(
      [...code.matchAll(/import\('\.\/([^']+)'\)/g)].map(([, folder]) => folder)
    ).toEqual(tools.map(({ id }) => id));
  });
});

describe('groupSharedModules', () => {
  /** Modules and what they import; `tool-…` are loaded with import() */
  const graph: Record<string, string[]> = {
    main: ['react', 'icon'],
    react: [],
    icon: ['react'],
    'tool-a': ['editor', 'form', 'react', 'icon'],
    'tool-b': ['editor', 'form', 'pair'],
    'tool-c': ['editor', 'form', 'pair', 'own'],
    editor: ['/node_modules/@codemirror/view/index.js', 'react'],
    '/node_modules/@codemirror/view/index.js': [],
    form: ['react'],
    pair: [],
    own: [],
  };
  const getModuleInfo = (id: string): ModuleInfo | null =>
    graph[id]
      ? {
          isEntry: id === 'main',
          importedIds: graph[id],
          importers: Object.keys(graph).filter((user) => graph[user].includes(id)),
          dynamicImporters: id.startsWith('tool-') ? ['main'] : [],
        }
      : null;

  it.each([
    ['react', 'shell'],
    ['icon', 'shell'],
    ['main', 'shell'],
    ['editor', 'editor'],
    ['/node_modules/@codemirror/view/index.js', 'editor'],
    ['form', 'tool-shared'],
    // Rollup decides about what only one or two tools need
    ['pair', undefined],
    ['own', undefined],
    ['tool-a', undefined],
    ['unknown', undefined],
  ])('puts %s into %s', (id, file) => {
    expect(groupSharedModules(id, { getModuleInfo })).toBe(file);
  });
});

const chunk = (
  fileName: string,
  source: string,
  imports: string[] = [],
  isEntry = false
): Chunk => ({ fileName, imports, isEntry, moduleIds: [`/repo${source}`] });
const chunks = [
  chunk('main.js', '/src/main.tsx', ['base.js'], true),
  chunk('base.js', '/src/App.tsx'),
  chunk('json.js', '/src/tools/json/index.tsx', ['editor.js', 'base.js']),
  chunk('editor.js', '/src/editor.ts', ['shared.js']),
  chunk('shared.js', '/src/shared.ts', ['main.js']),
  chunk('url.js', '/src/tools/url/index.tsx', ['shared.js']),
  ...LOCALES.map((code) => chunk(`${code}.js`, `/src/i18n/${code}.ts`)),
];
const assets = getPageAssets(chunks, ['json', 'url']);

describe('files of a page', () => {
  it('are the shell, one language and one tool with all it imports', () => {
    expect(getInitialFiles(assets, 'ko-KR').sort()).toEqual([
      'base.js',
      'ko-KR.js',
      'main.js',
    ]);
    expect(getInitialFiles(assets, 'en-US', 'json').sort()).toEqual([
      'base.js',
      'editor.js',
      'en-US.js',
      'json.js',
      'main.js',
      'shared.js',
    ]);
  });

  it('stop the build when a tool or a language is in the shell', () => {
    for (const file of ['json.js', 'ja-JP.js']) {
      const [main, ...rest] = chunks;
      expect(() =>
        getPageAssets(
          [{ ...main, imports: ['base.js', file] }, ...rest],
          ['json', 'url']
        )
      ).toThrow('part of the first load of every page');
    }
    expect(() => getPageAssets(chunks, ['nope'])).toThrow(
      'no file with /src/tools/nope/index.tsx'
    );
  });
});

describe('findOverLimit', () => {
  const sizes: Record<string, number> = { 'editor.js': 500, 'ja-JP.js': 30 };
  const size = (file: string) => sizes[file] ?? 10;
  // Home: 2 files and Japanese = 50; json: 2 more files and the editor = 570

  it('accepts pages up to the limit', () => {
    expect(findOverLimit(assets, size, { home: 50, tool: 570 })).toEqual([]);
  });

  it('names the largest page of each kind over the limit', () => {
    expect(findOverLimit(assets, size, { home: 49, tool: 569 })).toEqual([
      'Initial JavaScript of home page (ja-JP): 50 bytes with gzip, limit 49',
      'Initial JavaScript of json (ja-JP): 570 bytes with gzip, limit 569',
    ]);
  });

  it('would notice a second language and the editor in the shell', () => {
    // Sizes in bytes at the time the limits were set
    const shell = 135_630;
    const japanese = 27_180;
    const smallestLanguage = 23_270;
    const editor = 132_520;
    const home = shell + japanese;
    expect(home).toBeLessThan(INITIAL_JS_LIMITS.home);
    expect(home + smallestLanguage).toBeGreaterThan(INITIAL_JS_LIMITS.home);
    expect(home + editor).toBeGreaterThan(INITIAL_JS_LIMITS.home);
  });
});

it('finds files the service worker does not keep', () => {
  const worker = 'precacheAndRoute([{url:"assets/a.js",revision:null}])';
  expect(findNotPrecached(worker, ['assets/a.js', 'assets/b.js'])).toEqual([
    'assets/b.js',
  ]);
});

describe('preloads in the HTML', () => {
  const allAssets: PageAssets = {
    shell: ['main.js'],
    tools: Object.fromEntries(
      tools.map(({ id }) => [id, [`assets/${id}.js`, 'assets/shared.js']])
    ),
    locales: Object.fromEntries(
      LOCALES.map((code) => [code, [`assets/${code}.js`]])
    ) as unknown as PageAssets['locales'],
  };
  const files = generateSiteFiles(template, pageDates, allAssets);
  const preloads = (root: ParentNode) =>
    [
      ...root.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]'),
    ].map((link) => {
      expect(link.getAttribute('crossorigin')).toBe('');
      return link.getAttribute('href');
    });

  it('are the language and the tool of the page', () => {
    expect(preloads(parse(files['ko-KR/json/index.html']))).toEqual([
      '/assets/ko-KR.js',
      '/assets/json.js',
      '/assets/shared.js',
    ]);
    expect(preloads(parse(files['ja-JP/index.html']))).toEqual([
      '/assets/ja-JP.js',
    ]);
    expect(preloads(parse(files['json/index.html']))).toEqual([
      '/assets/json.js',
      '/assets/shared.js',
    ]);
    // The service worker answers every address with this file
    expect(preloads(parse(files[APP_SHELL]))).toEqual([]);
  });

  it.each([
    ['ko-KR', 'en-US'],
    ['fr-FR', 'ko-KR'],
    [null, 'ja-JP'],
    [null, 'es'],
    [null, 'zh-TW'],
    [null, 'fr-FR'],
    [null, ''],
    ['(blocked)', 'ja-JP'],
  ])(
    'without a language in the address: stored %s, browser %s',
    (stored, browser) => {
      if (stored === '(blocked)') blockStorage();
      else if (stored) localStorage.setItem(LOCALE_STORAGE_KEY, stored);
      vi.spyOn(navigator, 'language', 'get').mockReturnValue(browser);
      const script = [
        ...parse(files['json/index.html']).querySelectorAll('script'),
      ].find(({ textContent }) => textContent!.includes('modulepreload'))!;
      new Function(script.textContent!)();
      try {
        // The app asks for exactly this language when it starts
        expect(preloads(document.head)).toEqual([
          `/assets/${detectLocale('/json/')}.js`,
        ]);
      } finally {
        document.head
          .querySelectorAll('link[rel="modulepreload"]')
          .forEach((link) => link.remove());
      }
    }
  );
});
