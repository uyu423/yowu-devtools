# AGENTS.md: rules for this repository

Workflow, coding rules and checks for people and AI agents. Follow it before and during any change, and update it in the same change when the workflow, the structure or a rule changes.

---

## 1) Languages

- Think in **English**. Give the user all explanations and results in **Korean**.
- Issues are written in Korean, commits, code comments and this file in English.
- UI text comes from i18n resources, whatever the output language is.

---

## 2) Structure

Monorepo with **pnpm + Turborepo**. **Run all commands from the repo root.**

- `apps/web/`: client with Vite, React 19 and Tailwind 4 (tools.yowu.dev)
  - `src/components/` shared UI, `src/hooks/`, `src/lib/` helpers, `src/workers/` web workers, `src/test/` test helpers
  - `src/tools/<toolId>/` one folder per tool, `src/i18n/` texts
  - `site-files.ts` HTML of all pages, sitemap and robots; `bundle.ts` limits for the first load
  - `eslint-rules/` the lint rules of the design system and their exceptions
- `apps/extension/`: Chrome extension that sends API requests without CORS limits. `apps/extension/README.md` has ids, tests in a browser and release.
- `packages/shared/`: messages and types that both apps use
- `test-data/`: large files (up to 2.6 MB) for tests by hand. They are just over the sizes from which the tools use a worker (`shouldUseWorkerForText`): `large-json.json` for JSON, `large-yaml.yaml` for YAML, `large-text-1.txt` with `large-text-2.txt` for Text Diff. `large-base64.txt` is a long input for Base64.
- `dist/`, `dev-dist/` and everything in them (HTML per tool, `sitemap.xml`, `robots.txt`) are generated and stay untracked.

---

## 3) Commands

- `pnpm install` (Node **24.15 or a later 24.x**, as in `.nvmrc`; the tests need it for jsdom)
- `pnpm dev`, `pnpm build`: both apps; `:web` or `:extension` at the end for one of them
- `pnpm lint`, `pnpm test`: all packages
- `pnpm --filter @yowu-devtools/web test:coverage`, the same with `extension`
- `pnpm --filter @yowu-devtools/web preview`: the built site

### Before a commit
- After a change of code, config, build settings or i18n: `pnpm lint` (fix warnings too), both `test:coverage` commands and `pnpm build`. For documents only, `pnpm lint` and `pnpm --filter @yowu-devtools/web test documentLinks` are enough.
- State in the commit or PR which commands you ran.

### Deploy
- A push to `main` that changes `apps/web`, `packages` or the workspace files starts `deploy.yml`: lint, tests, build, GitHub Pages. Other changes do not deploy; `docs.yml` checks the links in documents on every push to `main` and in PRs.
- GitHub Pages cannot send headers of its own. Something that needs them, such as `SharedArrayBuffer`, works on the dev server, which sets COOP and COEP, but not on the live site.
- The extension is not deployed by a workflow.

---

## 4) Coding Style

- TypeScript, ES modules, functional React components, 2 spaces. Keep changes small and follow the patterns around them.
- Components **PascalCase** (`JsonTool.tsx`), hooks `useX` (`useRecentTools.ts`), helpers **camelCase**. The file has the name of its export.
- Import with `@/` from the `src/` of the same package. Never import from the other app; use `packages/shared`.
- Import CommonJS packages by name where possible: their default export differs between Vitest and the build. Add code that uses a new one to `src/test/commonJsPackages.ts`; `commonJsPackages.test.ts` runs it as the build bundles it.
- Before you add a package, check its size and that its licence fits GPL-3.0-or-later.
- Run heavy parsing or formatting in `src/workers/`, so that large inputs do not block the page.

### Design System
- `docs/design/DESIGN_SYSTEM.md` is the source of truth for the UI of `apps/web`: tokens, components, page patterns, mobile, writing and the checklist before merging. Read it before UI work and change it together with the code. It wins over design skills and existing code.
- `.claude/rules/design-system.md` has the short rules for UI work. Claude Code loads it for UI files; every other agent must read it too.
- Lint and tests enforce part of the guide ("Automatic checks" there). Use a token or a shared component instead of adding to `apps/web/eslint-rules/exceptions.js`: that list only gets shorter.
- Tailwind utility classes; `clsx` / `tailwind-merge` for conditional classes.

### First Load
- A page loads the app shell, one language and one tool. `src/tools/index.ts` has the metadata of all tools and loads each with `import()`. The file of a tool exports only `defaultState` and `Component`. `width` in the metadata must match the outer element of the tool (tested).
- In the app, import only types from `src/i18n`. `src/lib/textLoader.ts` loads the texts of one language.
- Load tools and texts only through `toolLoader` and `textLoader`. They try again after a failure (a deploy removes the files of the old version). Only a page without user input may then reload itself, once.
- `INITIAL_JS_LIMITS` in `apps/web/bundle.ts` limits the initial JavaScript, and `checkPrecache()` requires every script, language and `tool-info` file in the service worker. `pnpm build` fails otherwise. Look for a new static import before raising a limit.
- Tests: `renderApp` loads all languages. Import `src/test/loadTools.ts` to open tools through `<App />`.

### Ads
- One ad per tool page, only with `GoogleAdsenseBlock`, none on the home page. "Ads" in `docs/design/DESIGN_SYSTEM.md` has the rule for its place: never between action and result, 48px to controls, and no movement when a result grows.
- Tests, local and test builds must never load real ads: Google counts them as page views. Ads and the AdSense script exist only on `PRODUCTION_HOST` (`src/lib/ads.ts`, inline script in `index.html`); other hosts show a placeholder. Do not add a script tag, preconnect or other request to Google.
- Do not change client, slot or format of the ad unit.

---

## 5) New Tools

Tests or the build fail if a step marked with * is missing.

1. `src/tools/<toolId>/index.tsx` exports `{ defaultState, Component }`. Keep the state with `useToolState`, and decide what a share link and the browser may keep (section 9). A tool that needs more than a short `index.tsx` keeps the page in `<Name>Tool.tsx`, types, defaults and filters in `state.ts`, its parts in `components/` and calculations in files without React.
2. * Metadata in `src/tools/index.ts`, with `keywords` in all 5 languages (the languages are not tested).
3. * Its id in one group in `src/tools/categories.ts`: home page, sidebar, command palette and static HTML use it. The build reads this file, so it imports neither icons nor tools.
4. * In every locale file: `tool.<key>`, `toolSummary.<key>` and `meta.<key>`.
5. * An entry in `TOOL_PAGES` in `apps/web/site-files.ts`, in the same order, and its features in `src/i18n/staticPages.ts`.
6. * An entry in `src/tools/adPlacement.test.tsx`.
7. * A share picture, also drawn again for another name or icon: `pnpm --filter @yowu-devtools/web exec node scripts/build-share-images.mjs [chromium]`, then look at it in `apps/web/public/share/`.
8. Optional help in `src/i18n/toolHelp/`, one file with all languages, listed in its `index.ts`.
9. Tests with 90% coverage for the tool alone, then `pnpm build`, and commit the changed `page-dates.json`.

`src/lib/homeContent.ts` is the only source for the content of the home page, for both `HomePage.tsx` and `site-files.ts`. `usePageSeo.test.tsx` requires the same lines in both.

---

## 6) UI Text

- No string literals for users in components and tools: use `t('namespace.key')` with texts from `src/i18n`.
- Add new keys to **all** locale files: `en-US` (default), `ko-KR`, `ja-JP`, `zh-CN`, `es-ES`.
- Keys are stable and semantic, not sentences. Share a key when the meaning is the same.
- `locales.test.ts` fails for a key that nothing reads. Add a key whose name is built at run time to `BUILT_AT_RUN_TIME` there.

---

## 7) Tests

- **Vitest + React Testing Library**, in `*.test.ts(x)` beside the module or in `__tests__/`.
- Lines, statements, functions and branches of `apps/web/src` and `apps/extension/src` must each stay at **90% or higher**, UI code included. The thresholds are in `apps/web/vite.config.ts` and `apps/extension/vitest.config.ts`, and the deploy workflow fails below them.
- New or changed code comes with tests. A bug fix includes a test that fails without the fix.
- Only locale data (`src/i18n`) and test helpers (`src/test`) are excluded. Do not lower thresholds, exclude source files or add coverage-ignore comments to pass.
- Tests must assert behaviour with independently derived expected values, including error paths. Tests without assertions do not count. No snapshots.
- Use `renderApp` from `src/test/renderApp.tsx` for UI that needs router, i18n or theme, and the fake `chrome` in `src/test/fakeChrome.ts` in the extension. Tests must pass in any system time zone.
- `apps/web/src/accessibility.test.tsx` runs axe-core on every page. Add the open state of a new kind of overlay or list there.
- Describe checks by hand in the PR where a test is not possible.

---

## 8) Pages, URLs and SEO

- Page URLs end with a slash (`/json/`, `/ko-KR/json/`). GitHub Pages answers the slashless form with a 301, so canonical, hreflang, sitemap and internal links must never use it.
- Build internal links with `buildLocalePath()`; build SEO URLs with `getPageUrl()` in `apps/web/site-files.ts`.
- Titles and descriptions for search engines live only in `meta` of the locale files, without the site name. `src/lib/seo.ts` adds it for both the build and the running app; do not set `document.title` anywhere else.
- With the site name, titles have at most 60 characters (35 in Korean, Japanese and Chinese) and descriptions 155 (80). Name what people search for first, and claim only what the tool does.
- The name of a page is the main phrase of its title: the title without a last `: …` or `(…)` (`getPageName` in `src/lib/seo.ts`). It is the `h1`, the name in structured data and, together with the short name of the sidebar, what the command palette finds. `src/i18n/index.ts` adds it as `tool.<key>.title` and `homepage.title`; do not write these into the locale files.
- Each page has exactly one `h1`: the page name, for tools in `ToolHeader`. Headings below it start at `h2` and skip no level.
- `apps/web/site-files.ts` generates every page with its content in `#root`; React replaces it. The HTML must not say anything the running app does not show. `usePageSeo.test.tsx` compares both for every page.
- `ToolInfoSection` shows help, features and related tools below each tool. It loads them from `tool-info/<locale>/<toolId>.json`, generated from the same data as the HTML, so do not import `staticPages.ts` or `toolHelp/` in the app.
- When a tool changes, check its help. `toolHelp.test.tsx` runs every example with the tool itself and checks the names of buttons and fields.
- `lastmod` in the sitemap is the date on which the title, description or content of a page last changed. `apps/web/page-dates.json` stores it with a hash of these texts. After a change of texts, `pnpm build` updates the file: commit it. `siteFiles.test.ts` fails if it is out of date. For a merge conflict in it, take either side and build again.
- After a deploy, the workflow submits the pages whose entry in `page-dates.json` differs from the one on the live site to search engines with IndexNow (`apps/web/indexnow.ts`). The build publishes `page-dates.json` and the key file `<key>.txt` for it; the key is public by design. A failed submission does not fail the deploy. Tests must never send real requests.

---

## 9) Privacy, Storage and PWA

### Input of the user
- There is no server of our own. Input is processed in the browser; only requests that the user starts leave it (API tools, loading a URL).
- Tool input must not reach analytics, ads or any URL a third party can read. Pass state between tools with router state, and build share links with `src/lib/shareUrl.ts`.
- The inline script in `index.html` that hides share payloads must stay before all third-party scripts.
- Without `shareStateFilter` in `useToolState`, a share link contains the **whole** state. Leave out secrets, content of files, results and what only the view needs (search text, selection). For requests, pass `removeSecrets`: `src/lib/secrets.ts` is the only place that decides what looks like a secret, and the user chooses in the share dialog. If a secret must stay in, set `isSensitive`, which shows a warning.
- A secret key of the user is a field of the state named with `keyField` and shown with `KeyField`: `src/lib/toolKey.ts` keeps it in memory for the visit. It is stored only if the user turns that on, and shared only if the user chooses so in the dialog.
- The state is also saved unencrypted in localStorage; `storedStateFilter` leaves parts out, such as responses and files. `src/lib/toolStateStore.ts` leaves out texts of more than a million characters, writes a moment after a change or when the user leaves, and has the rule for two tabs. Tests read the stored state with `src/test/leavePage.ts`. The help of a tool must say which secrets it saves or shares.

### Storage keys
- Define them in `src/lib/storageKeys.ts` with the prefix **`yowu-devtools:`**, for localStorage and sessionStorage: `common:<name>` for settings, `<toolId>:state` for the state of a tool, `<toolId>:remember-key` for the choice to store its key, `<toolId>:<category>` for its other values (history, presets, `ui:<slot>`), `share:<name>` for what several tools use.
- The browser can block the storage or run out of space, and stored data can be damaged or newer than the code. Use `src/lib/safeStorage.ts` (enforced by ESLint), for lists `useStoredValue`, for one text `safeLocalStorage.subscribe` with `useSyncExternalStore`; both follow other tabs. They keep in memory what cannot be stored and never replace data they cannot read. Save only when the user changes something, never on mount. The one exception is `removeLegacyKey()`, which takes a secret key out of the storage.
- `src/storedData.test.tsx` has an example of the data of every key as users have it. Add one for a new key, and convert old data instead of changing its example.

### API Burst Test and extension
- The limits of API Burst Test (`HARD_LIMITS` in its `limits.ts`) keep it from being used to attack servers and protect the memory of the browser. Do not raise them or make them optional. `engine.ts` applies those for the load and the body again, because shared or saved values bypass the form. The user confirms permission to test the server again on every visit: never save this answer.
- The extension reaches users later than the web app, after a review by the store. The web app must keep working with older versions of it.
- The extension asks for hosts only when a request needs them. A new permission also changes what `apps/extension/PRIVACY_POLICY.md` has to say.

### PWA
- The service worker is the only source for "an update is available" (`src/lib/pwa`). Do not compare version strings; `version.json` is still published only for clients older than v1.6.0.
- Never reload a tab the user did not ask to update. The one exception is a tool or the first texts that cannot be loaded (`recover()` in `src/lib/chunkLoader.ts`): nothing the user entered is on the page then, and it reloads at most once.
- The service worker serves `app-shell.html`, never `index.html`, which has the content of the home page.

---

## 10) Issues, Commits and PRs

- Every change starts from a GitHub issue: bugs, metric-based improvements, dependencies, new tools. Search open and closed issues first, and use the templates in `.github/ISSUE_TEMPLATE`.
- Labels: one `priority:*`, plus `bug`, `enhancement`, `metrics`, `maintenance` or `new-tool`. Add `status:in-progress` when work starts and `needs-owner` when only the owner can decide.
- **Conventional Commits** in imperative mood (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`, `perf:`, `style:`), one topic per commit. Reference the issue (`Refs #12`). Do not use closing keywords: merging is not the end of the work.
- A PR has a summary with the reason, the issue, screenshots for UI changes, the commands you ran and the checks by hand.
- After the deploy, check the live site, tick the finished items, comment with the commits, the checks and the Actions link, then close. Leave unfinished items open or move them to a new issue.
- The [project board](https://github.com/users/uyu423/projects/1) shows overall progress and mirrors the issues: closed, `needs-owner`, `status:verifying` (deployed, checking the live site), `status:in-progress`, otherwise waiting. Change labels, not the board.
- The repository is public: never post visitor, search or revenue figures, credentials or personal data. Report security problems to the owner privately instead of opening an issue.

---

## 11) Documents

| File | For |
| --- | --- |
| `README.md` | Visitors and new contributors: purpose, privacy, start |
| `AGENTS.md` (`CLAUDE.md` and `.cursorrules` point to it) | Everyone who changes the code |
| `docs/design/DESIGN_SYSTEM.md`, `.claude/rules/` | UI work |
| `RELEASE_NOTES.md`, `apps/extension/CHANGELOG.md` | Users: what changed in each version |
| `apps/extension/README.md` | Building, testing and releasing the extension |
| `apps/extension/PRIVACY_POLICY.md` | Users of the extension. Its address is registered in the Chrome Web Store: do not move it |

- Do not add plans, requirements, test logs or reports per version as files. Plans belong in GitHub issues, results in issue comments, history in git and `RELEASE_NOTES.md`.
- Delete a document in the change that makes it obsolete, and the links to it. `documentLinks.test.ts` finds links to missing files.
- Put a reason next to the code it explains. This file is loaded in every session: add only what the code cannot show.
