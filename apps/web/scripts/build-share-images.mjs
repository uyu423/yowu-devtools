/**
 * Draws public/share/<id>.png, the pictures that messengers and social networks
 * show for a link: one per tool and home.png.
 *
 *     pnpm --filter @yowu-devtools/web exec node scripts/build-share-images.mjs [chromium]
 *
 * Run it after a tool was added or got another name or icon, and look at the
 * result. Not part of the build, because it needs Chromium. The names are the
 * same in every language, so the pictures are too.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const WEB = path.resolve(import.meta.dirname, '..');
const OUT = path.join(WEB, 'public/share');
const chromium = process.argv[2] ?? 'chromium';
const dataUrl = (file, type) =>
  `data:${type};base64,${readFileSync(path.join(WEB, file)).toString('base64')}`;

const FONT = dataUrl('src/assets/fonts/nanum-latin.woff2', 'font/woff2');
const LOGO = dataUrl('src/assets/yowu-logo.jpeg', 'image/jpeg');

// The light colours of docs/design/DESIGN_SYSTEM.md
const page = (mark, name, note) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Site; src: url(${FONT}) format('woff2'); font-weight: 300 900 }
* { box-sizing: border-box; margin: 0 }
body { width: 1200px; height: 630px; padding: 88px 96px 72px; background: #f9fafb; color: #111827;
  font-family: Site; display: flex; flex-direction: column; border-bottom: 16px solid #2563eb }
.mark { width: 152px; height: 152px; border-radius: 32px; background: #eff6ff; color: #2563eb;
  display: grid; place-items: center }
.mark img { width: 152px; height: 152px; border-radius: 50%; border: 2px solid #e5e7eb }
h1 { margin-top: 44px; font-size: 100px; line-height: 1.15; font-weight: 800; letter-spacing: -2px;
  white-space: nowrap }
p { margin-top: 12px; font-size: 38px; color: #4b5563 }
footer { margin-top: auto; display: flex; align-items: center; gap: 20px; font-size: 38px; font-weight: 700 }
footer img { width: 60px; height: 60px; border-radius: 50%; border: 2px solid #e5e7eb }
</style><div class="mark">${mark}</div><h1>${name}</h1><p>${note}</p>
<footer>${name === "Yowu's DevTools" ? '' : `<img src="${LOGO}" alt="">`}tools.yowu.dev</footer>`;

const server = await createServer({
  root: WEB,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, watch: null },
  appType: 'custom',
});
const temp = mkdtempSync(path.join(tmpdir(), 'share-'));
try {
  const { tools } = await server.ssrLoadModule('/src/tools/index.ts');
  const pictures = [
    ['home', `<img src="${LOGO}" alt="">`, "Yowu's DevTools", 'Free tools for developers, in your browser'],
    ...tools.map(({ id, icon, title }) => [
      id,
      renderToStaticMarkup(createElement(icon, { size: 88, strokeWidth: 1.75 })),
      title,
      'Free online developer tool',
    ]),
  ];
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  for (const [id, mark, name, note] of pictures) {
    const html = path.join(temp, `${id}.html`);
    writeFileSync(html, page(mark, name, note));
    execFileSync(chromium, [
      '--headless=new', '--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb',
      `--user-data-dir=${path.join(temp, 'profile')}`, '--window-size=1200,630',
      `--screenshot=${path.join(OUT, `${id}.png`)}`, `file://${html}`,
    ], { stdio: 'ignore' });
  }
  console.log(`${pictures.length} pictures in ${path.relative(WEB, OUT)}`);
} finally {
  await server.close();
  rmSync(temp, { recursive: true, force: true });
}
process.exit(0);
