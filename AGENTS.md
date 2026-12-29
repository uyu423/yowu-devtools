# AGENTS.md — Repository Guidelines (Single Source of Truth)

This document defines the **workflow, coding standards, and verification rules** for this repository.  
AI Agents and humans must follow it before and during any change.

---

## 1) Think & Output Language

- **Think phase:** write internal reasoning in **English**.
- **Output phase:** return **all user-facing explanations and final results in Korean**.
- **UI text:** must come from **i18n resources** (do not hard-code strings), regardless of output language.

---

## 2) Project Structure & Module Organization

- Monorepo managed by **pnpm + Turborepo**. **Run all commands from repo root.**
- Packages:
  - `apps/web/`: **Vite + React 19** client  
    Key areas:
    - `src/components/` — shared UI components
    - `src/tools/` — tool pages/features
    - `src/hooks/` — React hooks
    - `src/lib/` — utilities, helpers, adapters
    - `src/i18n/` — locale resources + i18n wiring
    - `src/workers/` — web workers for heavy parsing/formatting
    - `public/` — static assets
  - `apps/extension/`: Chrome extension built with Vite; shares code via shared package
  - `packages/shared/`: cross-package helpers/types exported from `src/`
- Docs & fixtures:
  - `docs/` holds reference docs
  - `test-data/` contains sample payloads/fixtures for tests and manual verification
- Build outputs:
  - `dist/`, `dev-dist/` are **generated** and should remain **untracked**.

---

## 3) Build, Test, and Development Commands

### Install
- `pnpm install` (Node **24.15 or a later 24.x**, as in `.nvmrc`; the tests need it for jsdom)

### Dev
- `pnpm dev` (all)
- `pnpm dev:web` / `pnpm dev:extension` (scoped)

### Lint
- `pnpm lint` (ESLint across packages)

### Tests
- `pnpm test` (Vitest; runs package-level suites)

### Build
- `pnpm build` (all)
- `pnpm build:web` / `pnpm build:extension` (scoped)
  - Web build typically runs `tsc -b` then `vite build`
  - Generates per-tool HTML plus sitemap/robots

### Preview (web)
- `pnpm --filter @yowu-devtools/web preview` (after build)

---

## 4) Post-Task Verification (Mandatory for Code/Config Changes)

**If you changed any code, config, build settings, or i18n resources, you MUST run:**

1. **Lint:** `pnpm lint`  
   - Fix **warnings as well as errors** when reasonable (especially for new/changed code).
2. **Tests:** `pnpm test`, and `pnpm --filter @yowu-devtools/web test:coverage` before merging  
   - Required if tests exist for the touched area (or if changes can affect parsing/formatting/core logic).
3. **Build:** `pnpm build`  
   - Mandatory for any code/config/i18n change.

**Then verify generated artifacts** (do not commit outputs):
- `dist/` / `dev-dist/` remain untracked
- Web outputs include expected files (examples):
  - per-tool HTML pages
  - `sitemap.xml`
  - `robots.txt`

✅ **Docs-only changes:** You may skip `pnpm build` / `pnpm test` if you did not change code/config/i18n.

When submitting work (commit/PR), state which commands you ran.

---

## 5) Coding Style & Naming Conventions

### General
- TypeScript + ES modules
- Functional React components
- 2-space indentation
- Keep changes minimal, focused, and consistent with existing patterns

### Naming
- Components: **PascalCase**  
  - File name mirrors exported component: `JsonTool.tsx`
- Hooks: `useX` naming (camelCase)  
  - File name mirrors hook: `useRecentTools.ts`
- Utilities/helpers: **camelCase**  
  - File name mirrors contents where practical

### Styling and Design System
- `docs/design/DESIGN_SYSTEM.md` is the source of truth for the UI of `apps/web`: tokens, components, page patterns, mobile, writing and the checklist before merging. Read it before UI work and change it together with the code. It wins over design skills and existing code.
- `.claude/rules/design-system.md` has the short rules for UI work. Claude Code loads it for UI files; every other agent must read it too.
- `docs/design/AUDIT.md` lists what differs from the guide today and which issue changes it.
- Tailwind utility classes; `clsx` / `tailwind-merge` for conditional classes.

### Imports / Path Aliases
- Use path aliases `@/` rooted at each package `src/`
- Prefer local module boundaries (avoid cross-app imports unless via `packages/shared`)
- Import CommonJS packages by name where possible: their default export differs between Vitest and the build. Add code that uses a new one to `src/test/commonJsPackages.ts`; `commonJsPackages.test.ts` runs it as the build bundles it.

### First Load
- A page loads the app shell, one language and one tool. `src/tools/index.ts` has the metadata of all tools and loads each with `import()`. The file of a tool exports only `defaultState` and `Component`. `width` in the metadata must match the outer element of the tool (tested).
- In the app, import only types from `src/i18n`. `src/lib/textLoader.ts` loads the texts of one language.
- Load tools and texts only through `toolLoader` and `textLoader`. They try again after a failure (a deploy removes the files of the old version). Only a page without user input may then reload itself, once.
- `INITIAL_JS_LIMITS` in `apps/web/bundle.ts` limits the initial JavaScript, and `checkPrecache()` requires every script, language and `tool-info` file in the service worker. `pnpm build` fails otherwise. Look for a new static import before raising a limit.
- Tests: `renderApp` loads all languages. Import `src/test/loadTools.ts` to open tools through `<App />`.

### Tool Groups and Search
- `src/tools/categories.ts` puts every tool into one group for the home page, the sidebar, the command palette and the static HTML. The build reads it, so it imports neither icons nor tools.
- A new tool needs its id in `categories.ts`, `toolSummary.<key>` in every locale file and `keywords` in all 5 languages in `src/tools/index.ts`. Tests check the first two.
- `src/lib/homeContent.ts` is the only source for the content of the home page, for both `HomePage.tsx` and `site-files.ts`. `usePageSeo.test.tsx` requires the same lines in both.

### Ads
- One ad per tool page, only with `GoogleAdsenseBlock`, none on the home page. "Ads" in `docs/design/DESIGN_SYSTEM.md` has the rule for its place: never between action and result, 48px to controls, and no movement when a result grows.
- Tests, local and test builds must never load real ads: Google counts them as page views. Ads and the AdSense script exist only on `PRODUCTION_HOST` (`src/lib/ads.ts`, inline script in `index.html`); other hosts show a placeholder. Do not add a script tag, preconnect or other request to Google.
- A new tool needs an entry in `src/tools/adPlacement.test.tsx`. Do not change client, slot or format of the ad unit.

### Performance & Workers
- For heavy parsing/formatting or CPU-heavy operations, prefer `src/workers/` to keep UI responsive.
- Avoid blocking the main thread for large inputs.

---

## 6) Language & i18n (UI Text Rules)

### Hard rules
- **No hard-coded UI string literals** in components/tools.
- All user-facing UI text must come from `src/i18n` resources.

### Usage
- Use `t('namespace.key')` (or the project’s standard i18n accessor) consistently.
- Add new keys to **all locale files** (e.g., `en-US.ts`, `ko-KR.ts`, etc.).
- Keep keys **stable** and **semantic** (avoid embedding full sentences as keys).
- Avoid duplicating near-identical strings—prefer shared keys when meaning is the same.

### Supported locales
- `en-US` (default), `ko-KR`, `ja-JP`, `zh-CN`, `es-ES`

---

## 7) Testing Guidelines

- Test stack: **Vitest + React Testing Library**
- Place tests close to features:
  - `*.test.ts` / `*.test.tsx` beside the module, or
  - `src/<feature>/__tests__/` if the feature is large
- Prefer deterministic unit tests over snapshot churn.

### Coverage: keep at least 90%
- Lines, statements, functions and branches of `apps/web/src` must each stay at **90% or higher**, UI code included. Thresholds live in `apps/web/vite.config.ts`, and the deploy workflow fails below them.
- The same minimum applies to `apps/extension/src` (thresholds in `apps/extension/vitest.config.ts`). Its tests use the fake `chrome` in `src/test/fakeChrome.ts`.
- Check with `pnpm --filter @yowu-devtools/web test:coverage` and `pnpm --filter @yowu-devtools/extension test:coverage`.
- New or changed code comes with tests, and a new tool must reach 90% on its own. A bug fix includes a test that fails without the fix.
- Only locale data (`src/i18n`) and test helpers (`src/test`) are excluded. Do not lower thresholds, exclude source files or add coverage-ignore comments to pass.
- Tests must assert behaviour with independently derived expected values, including error paths. Tests without assertions do not count.
- Use `renderApp` from `src/test/renderApp.tsx` for UI that needs router, i18n or theme. Tests must pass in any system time zone.

- Use `test-data/` fixtures when exercising parsers/formatters and edge cases.
- If automated coverage is missing, include **manual verification steps** in the PR description.

---

## 8) Commit & Pull Request Guidelines

### Commits
- Use **Conventional Commits** in imperative mood:
  - `feat: ...`, `fix: ...`, `refactor: ...`, `docs: ...`, `chore: ...`, `test: ...`, `perf: ...`, `style: ...`
- Keep commits self-contained; avoid mixing unrelated changes.

### PRs
Include:
- Summary + rationale + linked issues (if any)
- Screenshots/GIFs for UI changes
- Manual verification steps (especially when tests don’t exist)
- Commands you ran (at minimum for code/config/i18n changes):
  - `pnpm lint`
  - `pnpm build`
  - plus `pnpm test` when applicable

---

## 9) Miscellaneous

- Build artifacts (`dist/`, `dev-dist/`) and generated files (`sitemap.xml`, `robots.txt`, per-tool HTML) are created automatically during build and should stay untracked.

## 10) Local Storage Key Rules

- Prefix **`yowu-devtools:`**; legacy `v1` prefixes are not used.
- Common settings live under `yowu-devtools:common:<name>` (theme, locale, favorites, recent-tools, sidebar state, tool-sort, PWA install dismissal).
- Tool data uses `yowu-devtools:<toolId>:state` for primary state and `yowu-devtools:<toolId>:<category>` for related values (histories, presets, `ui:<slot>`, dismiss flags, etc.).
- Cross-tool/shared caches use `yowu-devtools:share:<name>` (e.g., extension granted-origins).
- Apply the same prefixing for sessionStorage when used; keep naming consistent with the localStorage scheme (e.g. `common:chunk-reload`, the note that a page reloaded itself for a missing file).

---

## 11) Page URL Rules

- Page URLs end with a slash (`/json/`, `/ko-KR/json/`). GitHub Pages answers the slashless form with a 301, so canonical, hreflang, sitemap and internal links must never use it.
- Build internal links with `buildLocalePath()`; build SEO URLs with `getPageUrl()` in `apps/web/site-files.ts`.

### Titles and HTML content
- Titles and descriptions for search engines live only in `meta` of the locale files, without the site name. `src/lib/seo.ts` adds it for both the build and the running app; do not set `document.title` anywhere else.
- With the site name, titles have at most 60 characters (35 in Korean, Japanese and Chinese) and descriptions 155 (80). Name what people search for first, and claim only what the tool does.
- The name of a page is the main phrase of its title: the title without a last `: …` or `(…)` (`getPageName` in `src/lib/seo.ts`). It is the `h1`, the name in structured data and, together with the short name of the sidebar, what the command palette finds. `src/i18n/index.ts` adds it as `tool.<key>.title` and `homepage.title`; do not write these into the locale files.
- Each page has exactly one `h1`: the page name, for tools in `ToolHeader`. Headings below it start at `h2` and skip no level.
- `apps/web/site-files.ts` generates every page with its content in `#root`; React replaces it. A new tool needs an entry in `TOOL_PAGES` there, `meta.<key>` in every locale file and its features in `src/i18n/staticPages.ts`. `siteFiles.test.ts` checks all of this.
- The HTML must not say anything the running app does not show. `ToolInfoSection` shows help, features and related tools below each tool. It loads them from `tool-info/<locale>/<toolId>.json`, generated from the same data as the HTML, so do not import `staticPages.ts` or `toolHelp/` in the app. `usePageSeo.test.tsx` compares both for every page.
- Help for a tool (what it does, steps, examples, questions) is optional: one file per tool with all languages in `src/i18n/toolHelp/`, listed in its `index.ts`. When a tool changes, check its help. `toolHelp.test.tsx` runs every example with the tool itself and checks the names of buttons and fields.
- `lastmod` in the sitemap is the date on which the title, description or content of a page last changed. `apps/web/page-dates.json` stores it with a hash of these texts. After a change of texts, `pnpm build` updates the file: commit it. `siteFiles.test.ts` fails if it is out of date. For a merge conflict in it, take either side and build again.
- After a deploy, the workflow submits the pages whose entry in `page-dates.json` differs from the one on the live site to search engines with IndexNow (`apps/web/indexnow.ts`). The build publishes `page-dates.json` and the key file `<key>.txt` for it; the key is public by design. A failed submission does not fail the deploy. Tests must never send real requests.
- The service worker serves `app-shell.html`, never `index.html`, which has the content of the home page.

---

## 12) PWA & Privacy Rules

- The service worker is the only source for "an update is available" (`src/lib/pwa`). Do not compare version strings; `version.json` is still published only for clients older than v1.6.0.
- Never reload a tab the user did not ask to update. The one exception is a tool or the first texts that cannot be loaded (`recover()` in `src/lib/chunkLoader.ts`): nothing the user entered is on the page then, and it reloads at most once.
- Tool input must not reach analytics, ads or any URL a third party can read. Pass state between tools with router state, and build share links with `src/lib/shareUrl.ts`.
- The inline script in `index.html` that hides share payloads must stay before all third-party scripts.

---

## 13) Issue Workflow

- Every change starts from a GitHub issue: bugs, metric-based improvements, dependencies, new tools. Search open and closed issues first, and use the templates in `.github/ISSUE_TEMPLATE`. Issues are written in Korean.
- Labels: one `priority:*`, plus `bug`, `enhancement`, `metrics`, `maintenance` or `new-tool`. Add `status:in-progress` when work starts and `needs-owner` when only the owner can decide.
- Reference the issue in commits (`Refs #12`). Do not use closing keywords: merging is not the end of the work.
- After the deploy, check the live site, tick the finished items, comment with the commits, the checks and the Actions link, then close. Leave unfinished items open or move them to a new issue.
- The [project board](https://github.com/users/uyu423/projects/1) shows overall progress and mirrors the issues: closed, `needs-owner`, `status:verifying` (deployed, checking the live site), `status:in-progress`, otherwise waiting. Change labels, not the board.
- The repository is public: never post visitor, search or revenue figures, credentials or personal data. Report security problems to the owner privately instead of opening an issue.

---

If this repository’s workflow changes (scripts, structure, i18n conventions), **update this file immediately** so it remains accurate.
