import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18N } from '@/i18n';
import { STATIC_PAGES } from '@/i18n/staticPages';
import type { LocaleCode } from '@/lib/constants';
import { buildLocalePath } from '@/lib/i18nUtils';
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
import {
  APP_SHELL,
  escapeHtml,
  generateSiteFiles,
  getPageUrl,
  TOOL_PAGES,
} from '../../site-files';

const JSON_LD = 'script[type="application/ld+json"]';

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
    ).toHaveLength(110);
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
    expect(new Set(seo.map(({ title }) => title)).size).toBe(110);
    expect(new Set(seo.map((page) => page.descriptions[0])).size).toBe(110);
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
      expect(metaContent(doc, 'property="og:locale"')).toBe(locale);
      const description = metaContent(doc, 'name="description"');
      expect(written[locale](description), `${address}: ${description}`).toBe(
        true
      );
      if (locale !== 'en-US') {
        const english = parse(fileOf(buildLocalePath('en-US', path)));
        expect(doc.title, address).not.toBe(english.title);
      }
      const texts = STATIC_PAGES[locale];
      const { whyItExists, availableTools } = I18N[locale].homepage;
      expect(
        [...doc.querySelectorAll('h2')].map((h2) => h2.textContent),
        address
      ).toEqual([
        ...(path === '/'
          ? [whyItExists, availableTools]
          : [texts.features, texts.relatedTools]),
        texts.otherLanguages,
      ]);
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
      expect(app).toMatchObject({
        name: doc.title,
        featureList: features,
        inLanguage: locale,
        url: getPageUrl(locale, path),
      });
      expect(breadcrumb.itemListElement[1].name).toBe(
        doc.querySelector('h1')!.textContent
      );
    }
  });

  it('links to existing pages in its language and to the other languages', () => {
    for (const { doc, locale, path, address } of pages) {
      const links = [...doc.querySelectorAll('#static-content a')];
      const href = (link: Element) => link.getAttribute('href')!;
      for (const link of links) {
        expect(href(link), address).toMatch(/^\/(.*\/)?$/);
        expect(fileOf(href(link)), `${address} -> ${href(link)}`).toBeTruthy();
      }
      const isLanguage = (link: Element) => link.hasAttribute('hreflang');
      expect(
        links
          .filter(isLanguage)
          .map((link) => [link.getAttribute('hreflang'), href(link)])
      ).toEqual(
        locales
          .filter((code) => code !== locale)
          .map((code) => [code, buildLocalePath(code, path)])
      );

      const others = links.filter((link) => !isLanguage(link)).map(href);
      const own = toolPaths.map((tool) => buildLocalePath(locale, tool));
      expect(others.filter((other) => !own.includes(other)), address).toEqual([]);
      expect(others).not.toContain(address);
      if (path === '/') expect(new Set(others).size).toBe(21);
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
      const html = generateSiteFiles(template, '')['ko-KR/json/index.html'];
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
      expect(() => generateSiteFiles(template.replace(part, ''), '')).toThrow(
        'exactly once'
      );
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
    for (const url of entries.values()) {
      expect(url.getElementsByTagName('xhtml:link')).toHaveLength(6);
      expect(url.querySelector('lastmod')!.textContent).toBe('2026-01-02');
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

describe('scripts in the page', () => {
  const runInlineScripts = (address: string) =>
    parse(fileOf(address))
      .querySelectorAll('script:not([src]):not([type])')
      .forEach((script) => new Function(script.textContent!)());

  afterEach(() => {
    document.documentElement.removeAttribute('data-js');
    document.body.innerHTML = '';
    history.replaceState(null, '', '/');
  });

  it('hide shared input before third-party scripts run', () => {
    for (const { doc, address } of pages) {
      const scripts = [...doc.querySelectorAll('script')];
      const share = scripts.findIndex((script) =>
        script.textContent!.includes('sharedPayload')
      );
      const external = scripts.findIndex((script) =>
        /^https?:/.test(script.getAttribute('src') ?? '')
      );
      expect(share, address).toBeGreaterThanOrEqual(0);
      expect(external, address).toBeGreaterThan(share);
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
