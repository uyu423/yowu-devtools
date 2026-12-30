// Contents of the HTML pages, tool-info/, sitemap.xml, robots.txt and 404.html.
// vite-plugin-generate-routes.ts writes them to dist/ after the build.
// No Node APIs and no `@/` alias here: vite.config.ts and the tests both load it.
import type { PageAssets } from './bundle';
import { INDEXNOW_KEY, PAGE_DATES_FILE, SITE } from './indexnow';
import { I18N } from './src/i18n';
import { STATIC_PAGES, type ToolKey } from './src/i18n/staticPages';
import { TOOL_HELP, TOOL_HELP_TITLES } from './src/i18n/toolHelp';
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  type LocaleCode,
} from './src/lib/constants';
import { getHomeContent, REPOSITORY_URL } from './src/lib/homeContent';
import { getPageSeo, SITE_NAME } from './src/lib/seo';
import { getToolInfoFile, type ToolInfo } from './src/lib/toolInfo';

export const SITE_URL = SITE;

/** Page for the service worker: the app without the content of any page. */
export const APP_SHELL = 'app-shell.html';

/**
 * Browser bar and start screen of the installed app: --color-canvas in dark and
 * in light mode. A manifest cannot read CSS variables (tested).
 */
export const THEME_COLOR = '#111827';
export const BACKGROUND_COLOR = '#f9fafb';

export interface ToolPage {
  id: string;
  path: string;
  /** Name in the sidebar and on the home page */
  title: string;
  i18nKey: ToolKey;
  keywords: string;
  related: readonly ToolKey[];
}

const HOME_KEYWORDS =
  'developer tools, json viewer, cron parser, base64 converter, url encode, time converter, yaml json, diff tool, client-only';

// src/tools/index.ts imports icons made with React, which the build does not
// load. siteFiles.test.ts checks that this list matches it.
export const TOOL_PAGES: readonly ToolPage[] = [
  {
    id: 'json',
    path: '/json',
    title: 'JSON Viewer',
    i18nKey: 'json',
    keywords:
      'json viewer, json formatter, json prettifier, json validator, json parser, json tree, json beautifier, online json tool',
    related: ['yaml', 'diff', 'apiDiff', 'jwtDecoder'],
  },
  {
    id: 'url',
    path: '/url',
    title: 'URL Encoder',
    i18nKey: 'url',
    keywords:
      'url encoder, url decoder, url encode, url decode, percent encoding, url encoding tool, query string encoder',
    related: ['urlParser', 'base64', 'curl'],
  },
  {
    id: 'base64',
    path: '/base64',
    title: 'Base64 Converter',
    i18nKey: 'base64',
    keywords:
      'base64 encoder, base64 decoder, base64 encode, base64 decode, base64url, base64 converter, text to base64',
    related: ['url', 'jwtDecoder', 'hash', 'propertiesYaml'],
  },
  {
    id: 'time',
    path: '/time',
    title: 'Time Converter',
    i18nKey: 'time',
    keywords:
      'epoch converter, unix timestamp, timestamp converter, epoch to date, date to epoch, unix time converter, iso 8601 converter',
    related: ['cron', 'uuid', 'jwtDecoder'],
  },
  {
    id: 'yaml',
    path: '/yaml',
    title: 'YAML Converter',
    i18nKey: 'yaml',
    keywords:
      'yaml to json, json to yaml, yaml converter, yaml parser, yaml formatter, yaml json converter, yaml validator',
    related: ['propertiesYaml', 'json', 'diff', 'cron'],
  },
  {
    id: 'diff',
    path: '/diff',
    title: 'Text Diff',
    i18nKey: 'diff',
    keywords:
      'text diff, diff tool, text compare, diff checker, text difference, unified diff, side by side diff',
    related: ['apiDiff', 'json', 'stringLength', 'sql', 'propertiesYaml'],
  },
  {
    id: 'cron',
    path: '/cron',
    title: 'Cron Parser',
    i18nKey: 'cron',
    keywords:
      'cron parser, cron expression, cron validator, cron generator, cron schedule, cron explainer, cron calculator',
    related: ['time', 'yaml', 'regex'],
  },
  {
    id: 'jwt-decoder',
    path: '/jwt-decoder',
    title: 'JWT Decoder',
    i18nKey: 'jwtDecoder',
    keywords:
      'jwt decoder, jwt parser, jwt token, json web token, jwt decode, jwt validator, jwt signature verification, jwt viewer, decode jwt',
    related: ['jwtEncoder', 'base64', 'time', 'json'],
  },
  {
    id: 'jwt-encoder',
    path: '/jwt-encoder',
    title: 'JWT Encoder',
    i18nKey: 'jwtEncoder',
    keywords:
      'jwt encoder, jwt token, json web token, jwt encode, jwt generator, jwt signing, hmac jwt, encode jwt, create jwt',
    related: ['jwtDecoder', 'hash', 'apiTester'],
  },
  {
    id: 'hash',
    path: '/hash',
    title: 'Hash Generator',
    i18nKey: 'hash',
    keywords:
      'hash generator, checksum calculator, md5, sha1, sha256, sha512, hmac, file hash, cryptographic hash, digest calculator, hash tool, checksum tool, fingerprint generator, hmac generator, hmac calculator, md5 calculator, sha1 calculator',
    related: ['password', 'uuid', 'base64', 'jwtEncoder'],
  },
  {
    id: 'uuid',
    path: '/uuid',
    title: 'UUID Generator',
    i18nKey: 'uuid',
    keywords:
      'uuid generator, ulid generator, uuid v4, uuid v7, ulid, unique identifier, guid generator, random id, timestamp id, uuid tool, ulid tool',
    related: ['password', 'hash', 'time'],
  },
  {
    id: 'password',
    path: '/password',
    title: 'Password Generator',
    i18nKey: 'password',
    keywords:
      'password generator, secure password, random password, password creator, strong password, password maker, password tool, password strength, password checker, online password generator, password builder',
    related: ['uuid', 'hash', 'stringLength'],
  },
  {
    id: 'url-parser',
    path: '/url-parser',
    title: 'URL Parser',
    i18nKey: 'urlParser',
    keywords:
      'url parser, url analyzer, url decoder, url components, query string parser, query params, url parameters, url query parser, query string analyzer, url query string, query parameter parser, url query decoder',
    related: ['url', 'curl', 'apiTester'],
  },
  {
    id: 'regex',
    path: '/regex',
    title: 'Regex Tester',
    i18nKey: 'regex',
    keywords:
      'regex tester, regular expression tester, regex tester online, regex debugger, pattern matcher, regex validator, regex visualizer, regex tool, regexp tester, pattern test, regex checker, regex builder',
    related: ['diff', 'stringLength', 'cron'],
  },
  {
    id: 'string-length',
    path: '/string-length',
    title: 'String Length',
    i18nKey: 'stringLength',
    keywords:
      'string length, character count, word count, line count, byte count, text counter, string counter, character counter, utf8 bytes, text analyzer, text statistics',
    related: ['diff', 'regex', 'password', 'sql'],
  },
  {
    id: 'api-tester',
    path: '/api-tester',
    title: 'API Tester',
    i18nKey: 'apiTester',
    keywords:
      'api tester, http client, rest api tester, api test tool, postman alternative, http request builder, api debugger, cors bypass, api testing, rest client, http tester, api request tool',
    related: ['curl', 'apiDiff', 'apiBurstTest', 'json'],
  },
  {
    id: 'curl-parser',
    path: '/curl',
    title: 'cURL Parser',
    i18nKey: 'curl',
    keywords:
      'curl parser, curl command parser, curl visualizer, parse curl, curl to api, curl converter, curl command analyzer, http request parser, curl command viewer',
    related: ['apiTester', 'urlParser', 'json'],
  },
  {
    id: 'api-diff',
    path: '/api-diff',
    title: 'API Response Diff',
    i18nKey: 'apiDiff',
    keywords:
      'api diff, api comparison, json diff, api response compare, response comparison, api testing, json comparison tool, api differ, endpoint comparison, api response diff',
    related: ['apiTester', 'diff', 'json', 'apiBurstTest'],
  },
  {
    id: 'image-studio',
    path: '/image-studio',
    title: 'Image Studio',
    i18nKey: 'imageStudio',
    keywords:
      'image editor, image resizer, image cropper, image converter, image compressor, online image editor, png to jpeg, webp converter, photo editor, image optimizer, resize image, crop image',
    related: ['videoStudio', 'base64', 'hash'],
  },
  {
    id: 'video-studio',
    path: '/video-studio',
    title: 'Video Studio',
    i18nKey: 'videoStudio',
    keywords:
      'video editor, video trimmer, video cutter, video cropper, video resizer, video converter, online video editor, mp4 converter, webm converter, video compressor, extract thumbnail, ffmpeg wasm',
    related: ['imageStudio', 'hash', 'time'],
  },
  {
    id: 'api-burst-test',
    path: '/api-burst-test',
    title: 'API Burst Test',
    i18nKey: 'apiBurstTest',
    keywords:
      'api load test, http load test, api performance test, api benchmark, http benchmark, latency test, rps test, stress test, burst test, hey alternative, ab alternative, load testing tool',
    related: ['apiTester', 'apiDiff', 'curl'],
  },
  {
    id: 'sql',
    path: '/sql',
    title: 'SQL Formatter',
    i18nKey: 'sql',
    keywords:
      'sql formatter, sql beautifier, sql minifier, mybatis log to sql, mybatis log parser, mysql formatter, postgresql formatter, plsql formatter, sql server formatter, mybatis preparing parameters',
    related: ['diff', 'stringLength', 'json'],
  },
  {
    id: 'properties-yaml',
    path: '/properties-yaml',
    title: 'Properties to YAML',
    i18nKey: 'propertiesYaml',
    keywords:
      'properties to yaml, yaml to properties, properties to yml, yml to properties, application.properties to yaml, application.yml converter, spring boot config converter, java properties converter',
    related: ['yaml', 'diff', 'base64'],
  },
];

/** Same addresses as buildLocalePath() in src/lib/i18nUtils.ts (tested). */
export function getPagePath(locale: LocaleCode, toolPath = '/'): string {
  const prefix = locale === DEFAULT_LOCALE ? '' : `/${locale}`;
  return `${prefix}${toolPath === '/' ? '/' : `${toolPath}/`}`;
}

/**
 * Final address of a page. GitHub Pages answers /json with a 301 to /json/, so
 * canonical, hreflang and the sitemap need the trailing slash.
 */
export const getPageUrl = (locale: LocaleCode, toolPath = '/') =>
  `${SITE_URL}${getPagePath(locale, toolPath)}`;

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

// "</script>" inside a string would end the block
const jsonLd = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const alternates = (toolPath: string) => [
  ...SUPPORTED_LOCALES.map(({ code }) => ({
    hreflang: code.split('-')[0],
    href: getPageUrl(code, toolPath),
  })),
  { hreflang: 'x-default', href: getPageUrl(DEFAULT_LOCALE, toolPath) },
];

/** Open Graph writes ko_KR */
const ogLocale = (locale: LocaleCode) => locale.replace('-', '_');

// The static content is for clients that do not run the app. With scripts it
// stays hidden until React replaces it, so nothing jumps. If the app itself
// fails to load, it is shown.
const STATIC_CONTENT_HEAD = `<script>
      document.documentElement.setAttribute('data-js', '');
      addEventListener('error', function (event) {
        if (event.target.type === 'module') {
          document.documentElement.removeAttribute('data-js');
        }
      }, true);
    </script>
    <style>
      html[data-js] #static-content { display: none; }
      #static-content { max-width: 48rem; margin: 0 auto; padding: 1.5rem; font: 16px/1.6 system-ui, sans-serif; color: var(--color-foreground); background: var(--color-canvas); }
      #static-content h1 { font-size: 1.75rem; font-weight: 700; margin: 1rem 0; }
      #static-content h2 { font-size: 1.25rem; font-weight: 600; margin: 1.5rem 0 0.5rem; }
      #static-content h3 { font-weight: 600; margin: 1rem 0 0.25rem; }
      #static-content ul { list-style: disc; padding-left: 1.5rem; }
      #static-content ol { list-style: decimal; padding-left: 1.5rem; }
      #static-content code { white-space: pre-wrap; overflow-wrap: anywhere; }
      #static-content a { color: var(--color-link); text-decoration: underline; }
    </style>`;

// /json/index.html -> /json/, so that the router knows the address. Runs before
// the share script of index.html, which stores the shared input in the history
// state that this replaceState() would clear.
const NORMALIZE_SCRIPT = `<script>
      if (location.pathname.endsWith('/index.html')) {
        history.replaceState(null, '', location.pathname.replace(/index\\.html$/, '') + location.search + location.hash);
      }
    </script>`;

// Same attributes as the preloads of Vite, or the file would be loaded twice
const modulePreload = (file: string) =>
  `<link rel="modulepreload" crossorigin href="/${file}">`;

/**
 * Loads the tool and the texts of the page at the same time as the main file,
 * which would ask for them only when it runs.
 */
function preloadTags(
  { tools, locales }: PageAssets,
  locale: LocaleCode,
  tool?: ToolPage
): string[] {
  const toolTags = (tool ? tools[tool.id] : []).map(modulePreload);
  if (locale !== DEFAULT_LOCALE) {
    return [...locales[locale].map(modulePreload), ...toolTags];
  }
  // Without a language in the address, the visitor decides: the same choice as
  // detectLocale() in src/lib/i18nUtils.ts (tested)
  return [
    ...toolTags,
    `<script>
      (function (files) {
        var locale;
        try {
          locale = localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)});
        } catch (error) {}
        if (!files[locale]) {
          var language = navigator.language || '';
          locale = files[language]
            ? language
            : Object.keys(files).find(function (code) {
                return code.split('-')[0] === language.split('-')[0];
              }) || '${DEFAULT_LOCALE}';
        }
        files[locale].forEach(function (file) {
          var link = document.createElement('link');
          link.rel = 'modulepreload';
          link.crossOrigin = '';
          link.href = '/' + file;
          document.head.append(link);
        });
      })(${JSON.stringify(locales)});
    </script>`,
  ];
}

function headTags(
  locale: LocaleCode,
  tool?: ToolPage,
  assets?: PageAssets
): string {
  const { title, description } = getPageSeo(I18N[locale].meta, tool?.i18nKey);
  const url = getPageUrl(locale, tool?.path);
  const name = tool ? I18N[locale].tool[tool.i18nKey].title : SITE_NAME;
  // Drawn by scripts/build-share-images.mjs, with the English title of the tool
  const image = `${SITE_URL}/share/${tool?.id ?? 'home'}.png`;
  const imageAlt = tool ? `${tool.title} – ${SITE_NAME}` : SITE_NAME;
  const meta = (attribute: 'name' | 'property', key: string, value: string) =>
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`;
  const app = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    url,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    ...(tool && {
      featureList: STATIC_PAGES[locale].toolFeatures[tool.i18nKey],
    }),
    creator: { '@type': 'Person', name: 'yowu' },
    inLanguage: locale,
  };
  const breadcrumb = tool && {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: SITE_NAME,
        item: getPageUrl(locale),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name,
        item: url,
      },
    ],
  };

  return [
    `<title>${escapeHtml(title)}</title>`,
    ...(assets ? preloadTags(assets, locale, tool) : []),
    meta('name', 'description', description),
    meta('name', 'keywords', tool?.keywords ?? HOME_KEYWORDS),
    `<link rel="canonical" href="${url}" />`,
    ...alternates(tool?.path ?? '/').map(
      ({ hreflang, href }) =>
        `<link rel="alternate" hreflang="${hreflang}" href="${href}" />`
    ),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:url', url),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', imageAlt),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', ogLocale(locale)),
    ...SUPPORTED_LOCALES.filter(({ code }) => code !== locale).map(({ code }) =>
      meta('property', 'og:locale:alternate', ogLocale(code))
    ),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    jsonLd(app),
    ...(breadcrumb ? [jsonLd(breadcrumb), NORMALIZE_SCRIPT] : []),
    STATIC_CONTENT_HEAD,
  ].join('\n    ');
}

const list = (items: string[]) =>
  `<ul>\n${items.map((item) => `<li>${item}</li>`).join('\n')}\n</ul>`;

/** Name and description of each tool, for the related tools. */
const toolItems = (locale: LocaleCode, tools: readonly ToolPage[]) =>
  tools.map(({ path, title, i18nKey }) => ({
    path,
    title,
    description: I18N[locale].tool[i18nKey].description,
  }));

const toolList = (
  locale: LocaleCode,
  items: ToolInfo['relatedTools']['items']
) =>
  list(
    items.map(
      ({ path, title, description }) =>
        `<a href="${getPagePath(locale, path)}">${escapeHtml(title)}</a><p>${escapeHtml(description)}</p>`
    )
  );

/** What the page says below the tool, in the HTML and in the running app. */
function getToolInfo(locale: LocaleCode, tool: ToolPage): ToolInfo {
  const texts = STATIC_PAGES[locale];
  const help = TOOL_HELP[tool.i18nKey]?.[locale];
  return {
    ...(help && { help: { titles: TOOL_HELP_TITLES[locale], ...help } }),
    features: {
      title: texts.features,
      items: texts.toolFeatures[tool.i18nKey],
    },
    relatedTools: {
      title: texts.relatedTools,
      items: toolItems(
        locale,
        tool.related.map((key) => TOOL_PAGES.find((t) => t.i18nKey === key)!)
      ),
    },
  };
}

/** One file per tool and language, so that the app loads only what it shows. */
export const generateToolInfoFiles = (): Record<string, string> =>
  Object.fromEntries(
    SUPPORTED_LOCALES.flatMap(({ code }) =>
      TOOL_PAGES.map((tool) => [
        getToolInfoFile(code, tool.id),
        JSON.stringify(getToolInfo(code, tool)),
      ])
    )
  );

/** Same elements and order as ToolInfoSection */
function helpContent(help: NonNullable<ToolInfo['help']>): string[] {
  const { titles, about, steps, examples, questions } = help;
  return [
    `<h2>${escapeHtml(titles.about)}</h2>`,
    `<p>${escapeHtml(about)}</p>`,
    `<h2>${escapeHtml(titles.steps)}</h2>`,
    `<ol>\n${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('\n')}\n</ol>`,
    `<h2>${escapeHtml(titles.examples)}</h2>`,
    ...examples.flatMap(({ title, text, values }) => [
      `<h3>${escapeHtml(title)}</h3>`,
      `<p>${escapeHtml(text)}</p>`,
      '<dl>',
      ...values.map(
        ([label, value]) =>
          `<dt>${escapeHtml(label)}</dt><dd><code>${escapeHtml(value)}</code></dd>`
      ),
      '</dl>',
    ]),
    `<h2>${escapeHtml(titles.questions)}</h2>`,
    ...questions.flatMap(({ question, answer }) => [
      `<h3>${escapeHtml(question)}</h3>`,
      `<p>${escapeHtml(answer)}</p>`,
    ]),
  ];
}

function toolContent(locale: LocaleCode, tool: ToolPage): string[] {
  const { title, description } = I18N[locale].tool[tool.i18nKey];
  const { help, features, relatedTools } = getToolInfo(locale, tool);
  return [
    `<p><a href="${getPagePath(locale)}">${escapeHtml(SITE_NAME)}</a></p>`,
    `<h1>${escapeHtml(title)}</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    ...(help ? helpContent(help) : []),
    `<h2>${escapeHtml(features.title)}</h2>`,
    list(features.items.map(escapeHtml)),
    `<h2>${escapeHtml(relatedTools.title)}</h2>`,
    toolList(locale, relatedTools.items),
  ];
}

/** Same elements and order as HomePage.tsx, from the same source */
function homeContent(locale: LocaleCode): string[] {
  const { title, intro, groups, about } = getHomeContent(
    I18N[locale],
    TOOL_PAGES,
    ({ i18nKey }) => i18nKey
  );
  return [
    `<h1>${escapeHtml(title)}</h1>`,
    `<p>${escapeHtml(intro)}</p>`,
    ...groups.flatMap((group) => [
      `<h2>${escapeHtml(group.title)}</h2>`,
      toolList(
        locale,
        group.tools.map(({ tool, summary }) => ({
          path: tool.path,
          title: tool.title,
          description: summary,
        }))
      ),
    ]),
    `<h2>${escapeHtml(about.title)}</h2>`,
    `<p>${escapeHtml(about.text)}</p>`,
    list(
      about.reasons.map(
        ([name, text]) =>
          `<strong>${escapeHtml(name)}</strong> – ${escapeHtml(text)}`
      )
    ),
    `<p>${escapeHtml(about.hosting)}</p>`,
    `<p><a href="${REPOSITORY_URL}">${escapeHtml(about.source)}</a></p>`,
  ];
}

const TITLE = /<title>[^<]*<\/title>/;
const EMPTY_ROOT = '<div id="root"></div>';

function replaceOnce(html: string, marker: string | RegExp, text: string) {
  const parts = html.split(marker);
  if (parts.length !== 2) {
    throw new Error(`index.html must contain ${marker} exactly once`);
  }
  return parts.join(text);
}

const pageContent = (locale: LocaleCode, tool?: ToolPage) =>
  tool ? toolContent(locale, tool) : homeContent(locale);

/**
 * When the texts of each page last changed, by address: the date and a hash of
 * the texts, "2026-12-29 1a2b3c4d". Stored in page-dates.json.
 */
export type PageDates = Readonly<Record<string, string>>;

/** FNV-1a. It only has to notice a change; Node's crypto is not available here. */
function hashText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Pages whose title, description or content changed get the date `today`. */
export function updatePageDates(known: PageDates, today: string): PageDates {
  return Object.fromEntries(
    SUPPORTED_LOCALES.flatMap(({ code }) =>
      [undefined, ...TOOL_PAGES].map((tool) => {
        const { title, description } = getPageSeo(
          I18N[code].meta,
          tool?.i18nKey
        );
        // Without markup: a new layout is not new content
        const content = pageContent(code, tool)
          .join('\n')
          .replace(/<[^>]*>/g, '');
        const hash = hashText([title, description, content].join('\n'));
        const address = getPagePath(code, tool?.path);
        const entry = known[address];
        return [
          address,
          entry?.endsWith(` ${hash}`) ? entry : `${today} ${hash}`,
        ];
      })
    )
  );
}

function pageHtml(
  template: string,
  locale: LocaleCode,
  tool?: ToolPage,
  assets?: PageAssets
) {
  const content = pageContent(locale, tool);
  let html = replaceOnce(template, /<html[^>]*>/, `<html lang="${locale}">`);
  html = replaceOnce(html, TITLE, headTags(locale, tool, assets));
  return replaceOnce(
    html,
    EMPTY_ROOT,
    `<div id="root"><main id="static-content">\n${content.join('\n')}\n</main></div>`
  );
}

// Every address renders from this file when the service worker answers, so it
// must not contain anything about a single page.
const appShellHtml = (template: string) =>
  replaceOnce(
    template,
    TITLE,
    `<title>${escapeHtml(SITE_NAME)}</title>\n    <meta name="robots" content="noindex" />`
  );

function sitemapXml(dates: PageDates): string {
  // Developers search for single tools ("json formatter"), so tools rank
  // above the home page
  const pages = [
    { path: '/', changefreq: 'weekly', priority: '0.8', localized: '0.8' },
    ...TOOL_PAGES.map(({ path }) => ({
      path,
      changefreq: 'monthly',
      priority: '1.0',
      localized: '0.9',
    })),
  ];
  const urls = pages.flatMap(({ path, changefreq, priority, localized }) =>
    SUPPORTED_LOCALES.map(
      ({ code }) => `  <url>
    <loc>${getPageUrl(code, path)}</loc>
${alternates(path)
  .map(
    ({ hreflang, href }) =>
      `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`
  )
  .join('\n')}
    <lastmod>${dates[getPagePath(code, path)].split(' ')[0]}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${code === DEFAULT_LOCALE ? priority : localized}</priority>
  </url>`
    )
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;
}

/**
 * GitHub Pages answers unknown addresses with 404.html. Known pages are sent
 * to their index.html, everything else to the home page.
 */
function notFoundHtml(): string {
  const knownPaths = SUPPORTED_LOCALES.flatMap(({ code }) =>
    ['/', ...TOOL_PAGES.map(({ path }) => path)].map(
      (path) => getPagePath(code, path).replace(/\/$/, '') || '/'
    )
  );
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Redirecting...</title>
  <script>
    (function() {
      var knownPaths = ${JSON.stringify(knownPaths)};
      var path = window.location.pathname.replace(/\\/+$/, '') || '/';
      var target = path !== '/' && knownPaths.includes(path) ? path : '';
      window.location.replace(target + '/index.html' + window.location.search + window.location.hash);
    })();
  </script>
</head>
<body>
  <p>Redirecting...</p>
</body>
</html>`;
}

/**
 * All generated files, by path inside dist/.
 * @param template - index.html as built by Vite
 * @param dates - for the sitemap, with an entry for every page
 * @param assets - files of the build to preload
 */
export function generateSiteFiles(
  template: string,
  dates: PageDates,
  assets?: PageAssets
): Record<string, string> {
  const files: Record<string, string> = {};
  for (const { code } of SUPPORTED_LOCALES) {
    for (const tool of [undefined, ...TOOL_PAGES]) {
      files[`${getPagePath(code, tool?.path).slice(1)}index.html`] = pageHtml(
        template,
        code,
        tool,
        assets
      );
    }
  }
  return {
    ...files,
    ...generateToolInfoFiles(),
    [APP_SHELL]: appShellHtml(template),
    '404.html': notFoundHtml(),
    'sitemap.xml': sitemapXml(dates),
    'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml`,
    // For indexnow.ts
    [`${INDEXNOW_KEY}.txt`]: INDEXNOW_KEY,
    [PAGE_DATES_FILE]: JSON.stringify(dates),
  };
}
