import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';
import { gzipSync } from 'zlib';
import {
  findNotPrecached,
  findOverLimit,
  getInitialFiles,
  getPageAssets,
  type PageAssets,
} from './bundle';
import {
  APP_SHELL,
  generateSiteFiles,
  generateToolInfoFiles,
  TOOL_PAGES,
  updatePageDates,
  type PageDates,
} from './site-files';

/** Serves the texts below the tools in development, where dist/ is not used. */
export function serveToolInfo(): Plugin {
  return {
    name: 'serve-tool-info',
    apply: 'serve',
    configureServer(server) {
      const files = generateToolInfoFiles();
      server.middlewares.use((req, res, next) => {
        const content = files[(req.url ?? '').split('?')[0].slice(1)];
        if (!content) return next();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(content);
      });
    },
  };
}

/**
 * Dates for the sitemap. They are in a committed file because a checkout does
 * not tell when a page changed. The build updates it; siteFiles.test.ts fails,
 * and with it the deploy, when the updated file was not committed.
 */
function readPageDates(today: string): PageDates {
  const file = './page-dates.json';
  const known = fs.readFileSync(file, 'utf-8');
  const dates = updatePageDates(JSON.parse(known), today);
  const updated = `${JSON.stringify(dates, null, 2)}\n`;
  if (updated !== known) {
    fs.writeFileSync(file, updated, 'utf-8');
    console.log('📅 Updated page-dates.json: commit it with your change');
  }
  return dates;
}

/** Writes the per-page HTML and the other site files to dist/ after the build. */
export function generateRoutes(): Plugin {
  let assets: PageAssets;
  return {
    name: 'generate-routes',
    apply: 'build',
    writeBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
      assets = getPageAssets(
        chunks,
        TOOL_PAGES.map(({ id }) => id)
      );

      const sizes = new Map(
        chunks.map(({ fileName, code }) => [fileName, gzipSync(code).length])
      );
      const gzipSize = (file: string) => sizes.get(file)!;
      const overLimit = findOverLimit(assets, gzipSize);
      if (overLimit.length > 0) {
        this.error(`${overLimit.join('\n')}\nSee INITIAL_JS_LIMITS in bundle.ts`);
      }
      for (const tool of [undefined, 'json']) {
        const files = getInitialFiles(assets, 'en-US', tool);
        const size = files.reduce((sum, file) => sum + gzipSize(file), 0);
        console.log(
          `📦 Initial JavaScript of ${tool ?? 'the home page'}: ${files.length} files, ${(size / 1000).toFixed(1)} kB with gzip`
        );
      }
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) {
        console.warn('index.html not found, skipping route generation');
        return;
      }

      const { version } = JSON.parse(fs.readFileSync('./package.json', 'utf-8'));
      const buildTime = new Date().toISOString();
      const files = {
        ...generateSiteFiles(
          fs.readFileSync(indexHtmlPath, 'utf-8'),
          readPageDates(buildTime.split('T')[0]),
          assets
        ),
        // GitHub Pages: no Jekyll, custom domain
        '.nojekyll': '',
        CNAME: 'tools.yowu.dev',
        // Read by clients older than v1.6.0
        'version.json': JSON.stringify({ version, buildTime }, null, 2),
      };

      for (const [name, content] of Object.entries(files)) {
        const file = path.join(distDir, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, content, 'utf-8');
      }
      console.log(`✅ Generated ${Object.keys(files).length} site files`);
    },
  };
}

/**
 * Fails the build when the installed app would miss something offline: a
 * script, or the texts below a tool. Workbox leaves files out silently, for
 * example by their size. Slices of the fonts are not checked: each is loaded
 * and cached when a page first needs it.
 */
export function checkPrecache(): Plugin {
  return {
    name: 'check-precache',
    apply: 'build',
    enforce: 'post',
    closeBundle: {
      // After the PWA plugin has written the service worker
      order: 'post',
      sequential: true,
      handler() {
        const distDir = path.resolve(process.cwd(), 'dist');
        const missing = findNotPrecached(
          fs.readFileSync(path.join(distDir, 'sw.js'), 'utf-8'),
          [
            APP_SHELL,
            ...fs
              .readdirSync(path.join(distDir, 'assets'))
              .filter((name) => !name.endsWith('.woff2'))
              .map((name) => `assets/${name}`),
            ...Object.keys(generateToolInfoFiles()),
          ]
        );
        if (missing.length > 0) {
          this.error(`Not available offline: ${missing.join(', ')}`);
        }
      },
    },
  };
}
