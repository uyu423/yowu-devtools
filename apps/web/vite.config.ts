import { APP_SHELL, BACKGROUND_COLOR, THEME_COLOR } from './site-files';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import {
  checkPrecache,
  generateRoutes,
  serveToolInfo,
} from './vite-plugin-generate-routes';
import { groupSharedModules } from './bundle';
import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'fs';

// Read package.json to get version
const packageJson = JSON.parse(readFileSync('./package.json', 'utf-8'));
const appVersion = packageJson.version;

// https://vite.dev/config/
export default defineConfig({
  define: {
    'import.meta.env.APP_VERSION': JSON.stringify(appVersion),
  },
  test: {
    environment: 'jsdom',
    // Full-page tests are slow on shared CI runners
    testTimeout: 20_000,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      // Locale files are plain data; src/test holds test helpers
      exclude: ['src/i18n/**', 'src/test/**'],
      reporter: ['text-summary', 'json-summary'],
      // Minimum required by AGENTS.md; the deploy workflow enforces it
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 90 },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    generateRoutes(),
    serveToolInfo(),
    VitePWA({
      registerType: 'prompt',
      // src/lib/pwa registers the worker
      injectRegister: false,
      includeAssets: [],
      // manifest 파일명을 manifest.json으로 설정 (호환성)
      manifestFilename: 'manifest.json',
      manifest: {
        id: '/',
        scope: '/',
        name: "Yowu's DevTools",
        short_name: 'DevTools',
        description:
          'Free online developer tools: JSON viewer, cron parser, Base64 converter, URL encoder, text diff, YAML converter, and more. All processing happens in your browser.',
        theme_color: THEME_COLOR,
        background_color: BACKGROUND_COLOR,
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        categories: ['developer', 'utilities', 'productivity'],
        shortcuts: [
          {
            name: 'JSON Viewer',
            short_name: 'JSON',
            description: 'Pretty print and traverse JSON',
            url: '/json/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'URL Encoder',
            short_name: 'URL',
            description: 'Encode/Decode URL strings',
            url: '/url/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'Base64 Converter',
            short_name: 'Base64',
            description: 'Encode/Decode Base64 strings',
            url: '/base64/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'YAML Converter',
            short_name: 'YAML',
            description: 'Convert YAML to JSON and vice versa',
            url: '/yaml/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'Text Diff',
            short_name: 'Diff',
            description: 'Compare two text files',
            url: '/diff/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'Time Converter',
            short_name: 'Time',
            description: 'Convert between time formats',
            url: '/time/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'Cron Parser',
            short_name: 'Cron',
            description: 'Parse and validate cron expressions',
            url: '/cron/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
          {
            name: 'JWT Decoder',
            short_name: 'JWT',
            description: 'Decode and verify JWT tokens',
            url: '/jwt-decoder/',
            icons: [
              {
                src: '/icon-192.png',
                sizes: '192x192',
              },
            ],
          },
        ],
        screenshots: [
          {
            src: '/screenshot-desktop-1.png',
            sizes: '1280x720',
            type: 'image/png',
            label: 'JSON Viewer - Desktop',
          },
          {
            src: '/screenshot-desktop-2.png',
            sizes: '1280x720',
            type: 'image/png',
            label: 'Command Palette - Desktop',
          },
          {
            src: '/screenshot-mobile-1.png',
            sizes: '390x844',
            type: 'image/png',
            label: 'Mobile View',
          },
          {
            src: '/screenshot-mobile-2.png',
            sizes: '390x844',
            type: 'image/png',
            label: 'Mobile Dark Mode',
          },
        ],
      },
      workbox: {
        // The first visit loads one tool and one language, but the installed app
        // works offline with all of them. checkPrecache() makes sure of it.
        // Fonts are the exception: nobody should download all slices, so a
        // slice not used before is replaced offline by a font of the system.
        // Every route renders from the app shell, so the per-route HTML files
        // (needed for SEO) are not cached. index.html is one of them: it has
        // the content of the home page.
        globPatterns: [
          APP_SHELL,
          'assets/**/*.{js,css,jpeg}',
          // Texts below the tools: per tool and language about 1 kB, with help
          // 3 to 5 kB
          'tool-info/**/*.json',
          'favicon.{ico,svg}',
          'icon-192.png',
        ],
        navigateFallback: `/${APP_SHELL}`,
        navigateFallbackDenylist: [/\/[^/?]+\.[^/]+$/],
        cleanupOutdatedCaches: true,
        // skipWaiting stays off: the page decides when to switch versions
        runtimeCaching: [
          {
            // Slices of the fonts (src/fonts.css). New ones get new names, so
            // the limit, about two sets, drops the ones no longer used
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              url.pathname.startsWith('/assets/') &&
              url.pathname.endsWith('.woff2'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'font-slices',
              expiration: { maxEntries: 40 },
            },
          },
          {
            // 31MB, needed only by Video Studio: cached after first use.
            // public/ffmpeg is a copy of dist/esm of @ffmpeg/core. After an
            // update of the package, copy both files again and rename the
            // cache, which otherwise keeps the old ones.
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && url.pathname.startsWith('/ffmpeg/'),
            handler: 'CacheFirst',
            options: { cacheName: 'ffmpeg-cache-0.12' },
          },
        ],
      },
    }),
    checkPrecache(),
  ],
  build: {
    // Supported browsers: the minimum of Tailwind 4. Set here because the
    // default of Vite moves to newer ones with each major version.
    target: ['chrome111', 'edge111', 'firefox128', 'safari16.4'],
    // A single small stylesheet: a tool must not wait for another file
    cssCodeSplit: false,
    // A slice of a font inside the stylesheet would be loaded by every page
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              debugName: 'shared modules',
              // getModuleInfo is a method and needs its context
              name: (id, context) =>
                groupSharedModules(id, {
                  getModuleInfo: (module) => context.getModuleInfo(module),
                }),
              // Otherwise React and the rest of the shell would move along with
              // the modules that import them
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Would allow SharedArrayBuffer. GitHub Pages cannot send these headers, so
  // Video Studio uses the core of FFmpeg that works without threads.
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  // Also set for preview server
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  // Optimize FFmpeg dependencies
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
  },
});
