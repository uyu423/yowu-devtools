import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { useTheme } from '@/hooks/useThemeHooks';
import { I18N } from '@/i18n';
import { STATIC_PAGES } from '@/i18n/staticPages';
import { TOOL_HELP, TOOL_HELP_TITLES } from '@/i18n/toolHelp';
import type { LocaleCode } from '@/lib/constants';
import { buildLocalePath } from '@/lib/i18nUtils';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { blockStorage } from '@/test/brokenStorage';
import {
  expectHeadingOrder,
  fileOf,
  files,
  locales,
  metaContent,
  pages,
  parse,
  seoOf,
  template,
  toolPaths,
} from '@/test/sitePages';
import { getToolI18nKey, tools } from '@/tools';
import { INDEXNOW_KEY } from '../../indexnow';
import pageDates from '../../page-dates.json';
import {
  APP_SHELL,
  escapeHtml,
  generateSiteFiles,
  getPageUrl,
  TOOL_PAGES,
  updatePageDates,
  type PageDates,
} from '../../site-files';

const JSON_LD = 'script[type="application/ld+json"]';
const toolsWithHelp = [
  '/json',
  '/url',
  '/base64',
  '/time',
  '/yaml',
  '/diff',
  '/cron',
  '/hash',
  '/uuid',
  '/password',
  '/url-parser',
  '/regex',
  '/jwt-decoder',
  '/jwt-encoder',
  '/string-length',
  '/curl',
  '/api-tester',
  '/api-diff',
  '/image-studio',
  '/video-studio',
  '/api-burst-test',
  '/sql',
  '/properties-yaml',
];

describe('page list', () => {
  it('has the tools of the app in the same order', () => {
    expect(
      TOOL_PAGES.map(({ id, path, title, i18nKey }) => [id, path, title, i18nKey])
    ).toEqual(
      tools.map((tool) => [tool.id, tool.path, tool.title, getToolI18nKey(tool)])
    );
  });

  it('has one page per tool and language', () => {
    expect(
      Object.keys(files).filter((name) => name.endsWith('index.html'))
    ).toHaveLength(120);
    expect(pages.every((page) => page.html)).toBe(true);
    expect(files['ko-KR/curl/index.html']).toBeTruthy();
  });

  it('relates each tool to at least three others', () => {
    for (const { i18nKey, related } of TOOL_PAGES) {
      expect(related).not.toContain(i18nKey);
      expect(new Set(related).size).toBe(related.length);
      expect(related.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('titles and descriptions', () => {
  it('are the same in all tags', () => {
    for (const { doc, address } of pages) {
      const { title, titles, descriptions } = seoOf(doc);
      expect(title, address).toMatch(/^\S.* \| Yowu's DevTools$/);
      expect(titles, address).toEqual([title, title]);
      expect(new Set(descriptions).size, address).toBe(1);
    }
  });

  it('are unique', () => {
    const seo = pages.map(({ doc }) => seoOf(doc));
    expect(new Set(seo.map(({ title }) => title)).size).toBe(120);
    expect(new Set(seo.map((page) => page.descriptions[0])).size).toBe(120);
  });

  it('fit into a search result', () => {
    const outside = pages.flatMap(({ doc, locale, address }) => {
      const wide = ['ko-KR', 'ja-JP', 'zh-CN'].includes(locale);
      const title = [...doc.title].length;
      const description = [...seoOf(doc).descriptions[0]].length;
      const fits =
        title <= (wide ? 35 : 60) &&
        description <= (wide ? 80 : 155) &&
        description > (wide ? 30 : 80);
      return fits ? [] : [`${address}: ${title}, ${description}`];
    });
    expect(outside).toEqual([]);
  });

  it('start with the words people search for', () => {
    const title = (address: string) => parse(fileOf(address)).title;
    expect(title('/time/')).toMatch(/^Unix Timestamp Converter/);
    expect(title('/json/')).toMatch(/^JSON Formatter & Viewer/);
    expect(title('/ko-KR/time/')).toMatch(/^유닉스 타임스탬프 변환기/);
    expect(title('/ja-JP/json/')).toMatch(/^JSON整形/);
  });

  it('do not praise the site or claim that it has no tracking', () => {
    const claims =
      /\bbest\b|\bmejor(es)?\b|최고의|最高の|最佳|最好|track|추적|トラッキング|追踪|跟踪|rastre/i;
    for (const { doc, address } of pages) {
      const { title, descriptions } = seoOf(doc);
      expect(`${title} ${descriptions[0]}`, address).not.toMatch(claims);
    }
    expect(JSON.stringify(STATIC_PAGES)).not.toMatch(claims);
    expect(JSON.stringify(TOOL_HELP)).not.toMatch(claims);
  });
});

describe('language', () => {
  const written: Record<LocaleCode, (text: string) => boolean> = {
    'en-US': (text) => /^[\x20-\x7e]+$/.test(text),
    'ko-KR': (text) => /[가-힣]/.test(text),
    'ja-JP': (text) => /[ぁ-ヿ]/.test(text) && !/[가-힣]/.test(text),
    'zh-CN': (text) => /[一-鿿]/.test(text) && !/[ぁ-ヿ가-힣]/.test(text),
    'es-ES': (text) =>
      /\b(de|y|o|en|con|un|una|los|las|el|la|tus)\b/i.test(text),
  };

  it('is that of the page in lang, title, description and headings', () => {
    for (const { doc, locale, path, address } of pages) {
      expect(doc.documentElement.lang).toBe(locale);
      const all = ['en_US', 'ko_KR', 'ja_JP', 'zh_CN', 'es_ES'];
      const own = `${locale.slice(0, 2)}_${locale.slice(3)}`;
      expect(metaContent(doc, 'property="og:locale"')).toBe(own);
      expect(
        [...doc.querySelectorAll('meta[property="og:locale:alternate"]')].map(
          (tag) => tag.getAttribute('content')
        )
      ).toEqual(all.filter((code) => code !== own));
      const description = metaContent(doc, 'name="description"');
      expect(written[locale](description), `${address}: ${description}`).toBe(
        true
      );
      if (locale !== 'en-US') {
        const english = parse(fileOf(buildLocalePath('en-US', path)));
        expect(doc.title, address).not.toBe(english.title);
      }
      const texts = STATIC_PAGES[locale];
      const { homepage, toolCategory } = I18N[locale];
      expect(
        [...doc.querySelectorAll('h2')].map((h2) => h2.textContent),
        address
      ).toEqual(
        path === '/'
          ? [
              toolCategory.convert,
              toolCategory.text,
              toolCategory.security,
              toolCategory.api,
              toolCategory.media,
              homepage.whyItExists,
            ]
          : [
              ...(toolsWithHelp.includes(path)
                ? Object.values(TOOL_HELP_TITLES[locale])
                : []),
              texts.features,
              texts.relatedTools,
            ]
      );
    }
  });

  it('has the same features in each language', () => {
    const features = (locale: LocaleCode) =>
      Object.values(STATIC_PAGES[locale].toolFeatures);
    const counts = (locale: LocaleCode) =>
      features(locale).map((items) => items.length);
    const english = features('en-US').flat();
    for (const locale of locales.filter((code) => code !== 'en-US')) {
      expect(counts(locale)).toEqual(counts('en-US'));
      // Only lists of names such as "MD5, SHA-1" may look the same
      const untranslated = features(locale)
        .flat()
        .filter((text) => english.includes(text) && /[a-z]{2}/.test(text));
      expect(untranslated).toEqual([]);
    }
  });
});

describe('page names', () => {
  const h1 = (address: string) =>
    parse(fileOf(address)).querySelector('h1')!.textContent;

  it('are the main phrase of the title in the language of the page', () => {
    for (const { doc, address } of pages) {
      const name = doc.querySelector('h1')!.textContent!;
      const rest = doc.title.slice(name.length);
      expect(doc.title.startsWith(name), address).toBe(true);
      expect(rest, address).toMatch(/^(: .+| \(.+\))? \| Yowu's DevTools$/);
    }
    expect(h1('/time/')).toBe('Unix Timestamp Converter');
    expect(h1('/ko-KR/time/')).toBe('유닉스 타임스탬프 변환기');
    expect(h1('/ko-KR/diff/')).toBe('텍스트 비교');
    expect(h1('/ko-KR/regex/')).toBe('정규표현식(정규식) 테스트');
    expect(h1('/ja-JP/')).toBe('開発者向けオンラインツール集');
    expect(h1('/zh-CN/json/')).toBe('JSON在线格式化与校验');
    expect(h1('/es-ES/cron/')).toBe('Expresiones cron');
  });

  it('are unique in each language', () => {
    for (const locale of locales) {
      const names = pages
        .filter((page) => page.locale === locale)
        .map(({ doc }) => doc.querySelector('h1')!.textContent);
      expect(new Set(names).size).toBe(24);
    }
  });
});

describe('content', () => {
  it('has one h1 and headings in order', () => {
    for (const { doc, address } of pages) expectHeadingOrder(doc, address);
  });

  it('is inside the root element, which React empties', () => {
    for (const { doc, address } of pages) {
      const root = doc.getElementById('root')!;
      expect(root.children, address).toHaveLength(1);
      expect(root.firstElementChild!.id).toBe('static-content');
      expect(
        [...doc.body.children].map(({ tagName }) => tagName),
        address
      ).toEqual(['DIV', 'SCRIPT']);
    }
  });

  it('lists the features, also in the structured data', () => {
    for (const { doc, locale, path } of pages.filter((p) => p.path !== '/')) {
      const { i18nKey } = TOOL_PAGES.find((page) => page.path === path)!;
      const features = STATIC_PAGES[locale].toolFeatures[i18nKey];
      const items = [...doc.querySelector('h2 + ul')!.children];
      expect(items.map((item) => item.textContent)).toEqual(features);

      const [app, breadcrumb] = [...doc.querySelectorAll(JSON_LD)].map(
        (script) => JSON.parse(script.textContent!)
      );
      const h1 = doc.querySelector('h1')!.textContent;
      expect(app).toMatchObject({
        name: h1,
        featureList: features,
        inLanguage: locale,
        url: getPageUrl(locale, path),
      });
      expect(breadcrumb.itemListElement[1].name).toBe(h1);
      expect(Object.keys(app)).not.toContain('aggregateRating');
      expect(Object.keys(app)).not.toContain('review');
    }
  });

  it('links to other existing pages in its language', () => {
    for (const { doc, locale, path, address } of pages) {
      const hrefs = [...doc.querySelectorAll('#static-content a')].map(
        (link) => link.getAttribute('href')!
      );
      // The only other address: the source code, on the home page
      if (path === '/') {
        expect(hrefs.pop()).toBe('https://github.com/uyu423/yowu-devtools');
      }
      const own = toolPaths.map((tool) => buildLocalePath(locale, tool));
      for (const href of hrefs) {
        expect(own, address).toContain(href);
        expect(href).toMatch(/^\/(.*\/)?$/);
        expect(fileOf(href), `${address} -> ${href}`).toBeTruthy();
      }
      expect(hrefs).not.toContain(address);
      // Home page: all tools. Tools: home page and at least three tools
      expect(new Set(hrefs).size).toBeGreaterThanOrEqual(path === '/' ? 23 : 4);
    }
  });
});

describe('escaping', () => {
  it('escapes the characters with a meaning in HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'
    );
  });

  it('keeps markup in texts from becoming elements', () => {
    const { meta, tool } = I18N['ko-KR'];
    const originals = [{ ...meta.json }, { ...tool.json }];
    const evil = `"><img src=x> $& </script><script>alert('1')</script>`;
    try {
      Object.assign(meta.json, { title: evil, description: evil });
      Object.assign(tool.json, { title: evil, description: evil });
      const html = generateSiteFiles(template, pageDates)[
        'ko-KR/json/index.html'
      ];
      const doc = parse(html);
      expect(doc.querySelector('img')).toBeNull();
      expect(html).not.toContain('<script>alert');
      expect(doc.title).toBe(`${evil} | Yowu's DevTools`);
      expect(metaContent(doc, 'name="description"')).toBe(evil);
      expect(doc.querySelector('h1')!.textContent).toBe(evil);
      expect(
        JSON.parse(doc.querySelector(JSON_LD)!.textContent!).description
      ).toBe(evil);
    } finally {
      Object.assign(meta.json, originals[0]);
      Object.assign(tool.json, originals[1]);
    }
  });

  it('stops the build when index.html has no place for the content', () => {
    for (const part of [/<title>.*<\/title>/, '<div id="root"></div>']) {
      expect(() =>
        generateSiteFiles(template.replace(part, ''), pageDates)
      ).toThrow('exactly once');
    }
  });
});

describe('addresses for search engines', () => {
  const site = 'https://tools.yowu.dev';

  it('are final addresses in canonical and hreflang', () => {
    const hreflangs = ['en', 'ko', 'ja', 'zh', 'es', 'x-default'];
    for (const { doc, path, address } of pages) {
      const links = (rel: string) =>
        [...doc.querySelectorAll(`head link[rel="${rel}"]`)].map((link) => [
          link.getAttribute('hreflang'),
          link.getAttribute('href'),
        ]);
      expect(links('canonical')).toEqual([[null, `${site}${address}`]]);
      expect(metaContent(doc, 'property="og:url"')).toBe(`${site}${address}`);
      expect(links('alternate')).toEqual(
        [...locales, 'en-US' as const].map((code, index) => [
          hreflangs[index],
          `${site}${buildLocalePath(code, path)}`,
        ])
      );
    }
  });

  it('are all in the sitemap', () => {
    const sitemap = new DOMParser().parseFromString(
      files['sitemap.xml'],
      'text/xml'
    );
    const entries = new Map(
      [...sitemap.querySelectorAll('url')].map((url) => [
        url.querySelector('loc')!.textContent!.replace(site, ''),
        url,
      ])
    );
    expect([...entries.keys()].sort()).toEqual(
      pages.map(({ address }) => address).sort()
    );
    for (const [address, url] of entries) {
      expect(url.getElementsByTagName('xhtml:link')).toHaveLength(6);
      expect(url.querySelector('lastmod')!.textContent, address).toBe(
        (pageDates as PageDates)[address].slice(0, 10)
      );
    }
    expect(
      ['/', '/ko-KR/', '/json/', '/ko-KR/json/'].map(
        (address) => entries.get(address)!.querySelector('priority')!.textContent
      )
    ).toEqual(['0.8', '0.8', '1.0', '0.9']);
    expect(files['robots.txt']).toContain(`Sitemap: ${site}/sitemap.xml`);
  });

  it.each([
    ['/json', '/json/index.html?a=1#d=x'],
    ['/ko-KR/json/', '/ko-KR/json/index.html?a=1#d=x'],
    ['/ja-JP', '/ja-JP/index.html?a=1#d=x'],
    ['/', '/index.html?a=1#d=x'],
    ['/nope', '/index.html?a=1#d=x'],
    ['/nope/index.html', '/index.html?a=1#d=x'],
  ])('404.html sends %s to %s', (pathname, target) => {
    const replace = vi.fn();
    const script = parse(files['404.html']).querySelector('script')!;
    new Function('window', script.textContent!)({
      location: { pathname, search: '?a=1', hash: '#d=x', replace },
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith(target);
  });
});

describe('dates in the sitemap', () => {
  const changed = (dates: PageDates) =>
    Object.keys(dates).filter((address) => dates[address].startsWith('2030'));

  it('are up to date (if not, run "pnpm build" and commit page-dates.json)', () => {
    expect(changed(updatePageDates(pageDates, '2030-01-01'))).toEqual([]);
    expect(Object.keys(pageDates).sort()).toEqual(
      pages.map(({ address }) => address).sort()
    );
    for (const entry of Object.values(pageDates)) {
      expect(entry).toMatch(/^20\d\d-[01]\d-[0-3]\d [\da-f]{8}$/);
    }
  });

  it('change only for the pages that show the changed text', () => {
    const text = I18N['ko-KR'].tool.curl;
    const { description } = text;
    try {
      Object.assign(text, { description: 'Something else' });
      // cURL Parser and the pages that list it as related
      expect(changed(updatePageDates(pageDates, '2030-01-01')).sort()).toEqual([
        '/ko-KR/api-burst-test/',
        '/ko-KR/api-tester/',
        '/ko-KR/curl/',
        '/ko-KR/url-parser/',
        '/ko-KR/url/',
      ]);
    } finally {
      Object.assign(text, { description });
    }
  });

  it('change for the home page with the short line of a tool', () => {
    const texts = I18N['ko-KR'].toolSummary;
    const { curl } = texts;
    try {
      Object.assign(texts, { curl: 'Something else' });
      expect(changed(updatePageDates(pageDates, '2030-01-01'))).toEqual([
        '/ko-KR/',
      ]);
    } finally {
      Object.assign(texts, { curl });
    }
  });
});

describe('scripts in the page', () => {
  const runInlineScripts = (address: string) =>
    parse(fileOf(address))
      .querySelectorAll('script:not([src]):not([type])')
      .forEach((script) => new Function(script.textContent!)());

  afterEach(() => {
    document.documentElement.removeAttribute('data-js');
    document.documentElement.removeAttribute('class');
    document.body.innerHTML = '';
    history.replaceState(null, '', '/');
  });

  it.each([
    // Stored theme, dark system, class before the first paint
    ['dark', false, 'dark'],
    ['light', true, 'light'],
    ['system', true, 'dark'],
    ['system', false, 'light'],
    [null, true, 'dark'],
    [null, false, 'light'],
  ])('set the theme %s with a dark system = %s to %s', (stored, dark, shown) => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: dark && query === '(prefers-color-scheme: dark)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    if (stored) localStorage.setItem(STORAGE_KEYS.common.theme, stored);
    runInlineScripts('/json/');
    expect(document.documentElement.className).toBe(shown);
    // The app agrees, so nothing changes when it starts
    renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(document.documentElement.className).toBe(shown);
  });

  it('set the theme when the storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    runInlineScripts('/');
    expect(document.documentElement.className).toBe('light');
  });

  it('set the theme when the browser blocks the storage', () => {
    blockStorage();
    runInlineScripts('/');
    expect(document.documentElement.className).toBe('light');
  });

  it('come with the colour scheme for each theme, also in the app shell', () => {
    const docs = [...pages.map(({ doc }) => doc), parse(files[APP_SHELL])];
    for (const doc of docs) {
      const styles = [...doc.querySelectorAll('head > style')].map((style) =>
        style.textContent!.replace(/\s+/g, ' ').trim()
      );
      expect(styles).toContain(
        'html { color-scheme: light; } html.dark { color-scheme: dark; }'
      );
    }
  });

  it('set the theme before third-party scripts and the app', () => {
    for (const { doc, address } of pages) {
      const scripts = [...doc.querySelectorAll('script')];
      const theme = scripts.findIndex((script) =>
        script.textContent!.includes(STORAGE_KEYS.common.theme)
      );
      const external = scripts.findIndex((script) => script.src);
      expect(theme, address).toBeGreaterThanOrEqual(0);
      expect(external, address).toBeGreaterThan(theme);
    }
  });

  it('hide shared input before third-party scripts run', () => {
    for (const { doc, address } of pages) {
      const scripts = [...doc.querySelectorAll('script')];
      const share = scripts.findIndex((script) =>
        script.textContent!.includes('sharedPayload')
      );
      // The only one is added by an inline script (next test)
      expect(
        scripts.filter((script) =>
          /^https?:/.test(script.getAttribute('src') ?? '')
        ),
        address
      ).toEqual([]);
      const ads = scripts.findIndex((script) =>
        script.textContent!.includes('adsbygoogle.js')
      );
      expect(share, address).toBeGreaterThanOrEqual(0);
      expect(ads, address).toBeGreaterThan(share);
    }
  });

  it('load AdSense early on the live site and nowhere else', () => {
    const docs = [...pages.map(({ doc }) => doc), parse(files[APP_SHELL])];
    for (const doc of docs) {
      const google = 'pagead2.googlesyndication.com';
      const script = [...doc.querySelectorAll('head > script')].filter((el) =>
        el.textContent!.includes(google)
      );
      expect(script).toHaveLength(1);
      // No tag of the page itself leads to Google: not even a preconnect
      expect(doc.querySelector(`[src*="google"], [href*="${google}"]`)).toBeNull();

      const run = (hostname: string) => {
        const head = document.createElement('head');
        new Function('location', 'document', script[0].textContent!)(
          { hostname },
          { createElement: () => document.createElement('script'), head }
        );
        return [...head.children] as HTMLScriptElement[];
      };
      const [ad, ...others] = run('tools.yowu.dev');
      expect(others).toEqual([]);
      expect(ad.src).toBe(
        `https://${google}/pagead/js/adsbygoogle.js?client=ca-pub-2516647367332809`
      );
      expect(ad.async).toBe(true);
      expect(ad.crossOrigin).toBe('anonymous');
      for (const host of ['localhost', '127.0.0.1', 'preview.tools.yowu.dev', '']) {
        expect(run(host), host).toEqual([]);
      }
    }
  });

  it('leave AdSense its proof of ownership without a script', () => {
    for (const { doc, address } of pages) {
      expect(metaContent(doc, 'name="google-adsense-account"'), address).toBe(
        'ca-pub-2516647367332809'
      );
    }
  });

  it('keep shared input when index.html is removed from the address', () => {
    history.replaceState(null, '', '/ko-KR/json/index.html?a=1#d=payload');
    runInlineScripts('/ko-KR/json/');
    expect(location.pathname + location.search + location.hash).toBe(
      '/ko-KR/json/?a=1'
    );
    expect(history.state).toEqual({ usr: { sharedPayload: 'payload' } });
  });

  it('hide the static content only while the app can start', () => {
    expect(fileOf('/json/')).toContain(
      'html[data-js] #static-content { display: none; }'
    );
    runInlineScripts('/json/');
    const root = document.documentElement;
    expect(root.hasAttribute('data-js')).toBe(true);

    const fail = (type: string) => {
      const script = document.createElement('script');
      script.type = type;
      document.body.append(script);
      script.dispatchEvent(new Event('error'));
    };
    // A blocked ad script is no reason to show it
    fail('text/javascript');
    expect(root.hasAttribute('data-js')).toBe(true);
    fail('module');
    expect(root.hasAttribute('data-js')).toBe(false);
  });
});

it('has one small file per tool and language for the running app', () => {
  const names = Object.keys(files).filter((name) =>
    name.startsWith('tool-info/')
  );
  expect(names.sort()).toEqual(
    locales
      .flatMap((locale) =>
        tools.map(({ id }) => `tool-info/${locale}/${id}.json`)
      )
      .sort()
  );
  for (const name of names) {
    const tool = tools.find(({ id }) => name.endsWith(`/${id}.json`))!;
    const hasHelp = toolsWithHelp.includes(tool.path);
    expect('help' in JSON.parse(files[name]), name).toBe(hasHelp);
    expect(new Blob([files[name]]).size, name).toBeLessThan(
      hasHelp ? 6000 : 2500
    );
  }
});

it('publishes the key and the page dates for IndexNow', () => {
  expect(files[`${INDEXNOW_KEY}.txt`]).toBe(INDEXNOW_KEY);
  const published = generateSiteFiles(template, pageDates)['page-dates.json'];
  expect(JSON.parse(published)).toEqual(pageDates);
});

it('gives the service worker a page without content', () => {
  const shell = parse(files[APP_SHELL]);
  expect(shell.title).toBe("Yowu's DevTools");
  expect(shell.getElementById('root')!.childNodes).toHaveLength(0);
  expect(
    shell.querySelector('#static-content, link[rel="canonical"], h1')
  ).toBeNull();
  expect(metaContent(shell, 'name="robots"')).toBe('noindex');
  // Same scripts as index.html, so the app starts
  expect(shell.querySelectorAll('script')).toHaveLength(
    parse(template).querySelectorAll('script').length
  );
  // noindex must not reach the real pages
  expect(
    pages.filter(({ doc }) => doc.querySelector('meta[name="robots"]'))
  ).toEqual([]);
});
