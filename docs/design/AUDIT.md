# UI audit of apps/web

State of the code at v1.12.1 (December 2026), for issue #59. It covers the app shell, the shared components and all 21 tools of that version. [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) defines the target. Delete this file, and the links to it, when #63 and #64 are both done.

Since v1.13.0 there are 23 tools. The new ones, sql and properties-yaml, were written with the guide and are not part of the findings and counts below. They use the tokens and change further only with the shared components (#61).

**Method.** Findings come from reading the code and from text searches without test files. Some large components were searched, not read line by line (for example the charts of API Burst Test and the panels of Video Studio). Nothing was run in a browser: points marked **[browser]** still need one. Paths are relative to `apps/web/src`. Line numbers are those of v1.12.1. Contrast values of today's palette classes were calculated by hand with the WCAG 2 formula. The token pairs of the guide are confirmed by `docs/design/contrast.mjs`: 68 pairs, 0 failures.

## Summary

1. There is no shared button, field, dialog or tab. The 266 `<button>` elements are in 81 files, and each defines its own look. An earlier count of 117 files does not match this search.
2. Solid blue means both "main action" and "selected option", so the main action does not stand out.
3. Nine overlays are not dialogs for assistive technology and do not keep the focus.
4. Several actions cannot be reached by keyboard or touch: they appear on hover only or are clickable `div` elements.
5. `text-gray-400` on white has 2.54:1 and is the usual colour for hints, icons and empty states.
6. Every tool puts options, main action, error and result in its own order.

## Pattern inventory

### Buttons

| Role | Variants | Examples |
|---|---|---|
| Primary | Radius `md` or `lg`, padding `px-3 py-2` to `px-6 py-2.5`, height `h-10` or none, dark mode `blue-600` or `blue-500` | `tools/uuid/index.tsx:270`, `tools/password/index.tsx:393`, `tools/api-tester/components/SendButton.tsx:61`, `tools/api-burst-test/components/RunControlBar.tsx:80`, `components/common/ShareModal.tsx:182` |
| Primary in another colour | Green copy, amber extract | `tools/image-studio/components/PipelinePanel.tsx:248`, `tools/video-studio/components/ThumbnailPanel.tsx:210` |
| Secondary | Outlined, grey fill, text only | `tools/url/index.tsx:119`, `tools/video-studio/components/CancelConfirmModal.tsx:74`, `tools/api-tester/components/BodyEditor.tsx:136` |
| Link to another tool | Blue or orange tint with shadow | `tools/api-tester/index.tsx:798` and `:821`, `tools/api-tester/components/ResponseViewer.tsx:359`, `tools/api-diff/components/ResultBanner.tsx:192` |
| Stop, delete | Red fill, red tint, red text | `tools/api-diff/components/TopSharedPanel.tsx:285`, `tools/video-studio/components/PipelinePanel.tsx:248`, `tools/api-diff/components/DomainPresetModal.tsx:248` |
| Disabled | `opacity-50`, `opacity-40`, grey fill, grey text | `tools/json/SearchBar.tsx:66`, `tools/api-burst-test/components/RunControlBar.tsx:84`, `tools/image-studio/components/PipelinePanel.tsx:232` |

White text on `blue-500` has 3.68:1, on `green-600` 3.30:1, on `emerald-600` 3.77:1, on `amber-600` 3.19:1. All are below 4.5:1.

### Icon buttons

- Padding `p-0.5`, `p-1`, `p-1.5` and `p-2` give targets from 16px (clear search, `tools/api-tester/components/HistorySidebar.tsx:391`) to 36px (`components/common/ToolHeader.tsx`).
- Many have only `title`. Without any name: star, menu, save and cancel in `tools/api-tester/components/HistorySidebar.tsx:183-233`, delete in `tools/api-tester/components/KeyValueEditor.tsx:143`, expand in `tools/api-diff/components/ResultBanner.tsx:210`, play and mute in `tools/video-studio/components/VideoPreview.tsx:477-488`, close in most tool dialogs.
- 10 tool files use `hidden sm:inline`, mostly to hide button text on mobile. In the 3 API tools it also hides the label of the cookie checkbox. Where a button has no `title` it then has no name, because `display: none` also hides the text from screen readers: `SendButton.tsx:49` and `:74`, `TopSharedPanel.tsx:292` and `:297`, `ResultBanner.tsx:202`. These include the primary actions of API Tester and API Diff.

### Fields

- Heights: `py-1`, `py-1.5`, `py-2`, `h-8`, `h-9`, `h-10`. Radius `rounded`, `md` and `lg`.
- Focus: `focus:ring-2` in most, `focus:ring-1` in the key/value editors (`tools/api-tester/components/KeyValueEditor.tsx:101`), a ring colour without a width in `tools/time/index.tsx:195` and `:252` and `tools/cron/index.tsx:338`.
- Borders `gray-200` or `gray-300`. `gray-300` on white has 1.47:1.
- Labels are often not connected with the field: time, cron (`:331`), hash, uuid, jwt-encoder, `TopSharedPanel.tsx:212`, `LoadModeForm.tsx:108`, `ResizePanel.tsx:99` of Image Studio. Key and value fields have only placeholders.
- Selection lists: the shared `Select`, and native `<select>` in hash, uuid, jwt-encoder and the 3 API tools.
- Checkboxes: the shared `Checkbox`, raw inputs with a long class list, and raw inputs with a short one, partly styled by `index.css:49-122`.

### Segmented controls and tabs

At least 6 forms: `ModeToggle` (2 looks), `tools/json/index.tsx:323`, `tools/hash/index.tsx:328-381`, `LoadModeForm.tsx:161-325` (joined and separate), pills in `tools/time/index.tsx:234`, theme buttons in `components/layout/Sidebar.tsx:610`. Tabs in `ResponseViewer.tsx:303` and `tools/api-burst-test/index.tsx:699` have no tab roles. Only `ModeToggle` and the theme buttons say which option is selected (`aria-pressed`). In the others only the colour shows it.

### Cards, badges, toolbars

- Panels use `rounded-md`, `rounded-lg` and, in API Burst Test, `rounded-xl`, with and without `shadow-sm`. Some borders have no colour for light mode (`border dark:border-gray-700`).
- `BetaBadge` and the "coming soon" badge in the sidebar have gradients and a pulsing animation (`components/ui/BetaBadge.tsx:53`, `components/layout/Sidebar.tsx:554`).
- `ActionBar` is used in 8 tools (url, base64, json, yaml, diff, curl-parser, string-length, url-parser) with a different `className` in several of them. The other tools build their own option area.

### Dialogs and drawers

| Overlay | `useDialog` and role | Escape |
|---|---|---|
| CommandPalette, ShareModal, StorageManagerModal, CorsModal | Yes | Yes |
| `tools/api-burst-test/components/AcknowledgmentModal.tsx:30` | No | No |
| `tools/api-diff/components/DomainPresetModal.tsx:108` | No | No |
| `tools/image-studio/components/PipelinePresetModal.tsx:124` | No | No |
| `tools/video-studio/components/PipelinePresetModal.tsx:124` | No | No |
| `tools/video-studio/components/CancelConfirmModal.tsx:39`, `LeaveConfirmModal.tsx:39` | No | Yes |
| `tools/string-length/index.tsx:131` | No | Only from the field |
| `tools/api-diff/components/HistorySidebar.tsx:136`, `tools/api-tester/components/HistorySidebar.tsx:321` | No | No |

Backdrops are `black/20`, `/40` or `/50`, with other values in dark mode. Questions before deleting use `window.confirm` (`StorageManagerModal.tsx:140`), a second click within 3 seconds (`DomainPresetModal.tsx:240`) or nothing (`ToolHeader` reset).

### Empty, loading and error states

- Empty: plain text, dashed box, icon with text, large icon in a dashed box. Most use `gray-400` text.
- Loading: `Loader2`, `div` with `border-2`, `div` with `border-b-2`, own SVG. `ResponseViewer.tsx:186` does not announce loading.
- Error: `ErrorBanner` has no `role="alert"`. Own versions exist in password (`:402`), jwt-decoder, `ResponseViewer.tsx:206`. Position: above everything (hash, studios), between input and result (url, base64), at the end (yaml), inside the result (json).
- Announced today: `PWAPrompt`, `ToolPage`, base64 (`:134`), json search and result, `RunControlBar.tsx:149`.

### Page layouts

| Tools | Width | Options | Primary action | Remarks |
|---|---|---|---|---|
| url, base64 | 5xl | Between input and result | None | The most consistent pair |
| json | 90rem | Above the input and in the result | None | Downloads at the bottom |
| yaml | 90rem | Below both columns | None | Fixed 42px spacer, swap button has only `title` |
| diff | 90rem | Below the inputs, after an ad | None | One drop area per input |
| regex | 90rem | Beside the pattern | None | Presets menu without Escape |
| time, cron | 3xl | Between or below the inputs | None | Copy buttons at the value |
| hash | 5xl | Above the input | None | Own drop area |
| uuid | 5xl | Card on top | At the end of the card | |
| password | 5xl | Below the count | Beside the count, aligned with `mt-6` | Ad between heading and result |
| jwt-decoder, jwt-encoder, url-parser, curl-parser | 5xl | Few | None | Many small tables with copy buttons |
| string-length | 5xl | Small buttons above the input | None | Large figures in cards |
| api-tester | 90rem | Below the URL | Right of the URL | |
| api-diff | 90rem | Below the URL | Right of the path | Ad between request and result |
| api-burst-test | 7xl | Left column | In a sticky bar above the URL | Up to 3 warnings before the form |
| image-studio, video-studio | Full | Right panel | Bottom of the panel | Ad below the preview |

The two-column layouts of yaml, diff and the API tools start at `lg`, where the open sidebar leaves 736px.

### Duplicated code

History sidebar (2), key/value editor (4), body editor (2), `PipelinePanel`, `PipelinePresetModal`, `CropPanel`, `ResizePanel` and `ExportPanel` (2 each). `tools/api-diff/components/HistoryDropdown.tsx` and `tools/api-tester/components/ExtensionStatus.tsx` are not used by the app. #61 can remove them after a last check.

## Shell and home

All of these points were changed in #62 (v1.16.0).

- `App.tsx`: hero, reasons, GitHub block and a card about the command palette come before the grid of tools at line 147. There is no search and no grouping. The owner's screenshots show no tool on the first screen of a phone.
- `components/layout/AppLayout.tsx:39` uses `h-screen`. On phones the browser bar can cover the bottom **[browser]**. There is no skip link.
- The command palette opens only with a shortcut. Touch users cannot open it.
- `components/layout/Sidebar.tsx`: the star is invisible until hover or focus (`:121`), sort order changes without telling its state, 4 texts have 10px, the settings are announced as a menu without being one (`:401`). The collapsed sidebar has no settings, language or theme.
- `components/common/PWAPrompt.tsx:35` lies over the content at the bottom. Its buttons (44px, visible focus) are a good example.
- `components/common/CommandPalette.tsx:295`: results are `div` elements without `listbox` and `option`, so the selected result is not announced.
- `tools/index.ts` has categories in mixed spelling (`viewer`, `converter`, `Converters`, `Generators`, `api`), and curl-parser has none. #62 needs clean ones for groups.

## Accessibility problems

| # | Problem | WCAG | Where |
|---|---|---|---|
| A1 | Clickable `div`, not reachable by keyboard | 2.1.1 | `HistorySidebar` of both API tools (`:154`, `:233`), preset lists (`DomainPresetModal.tsx:175`, `PipelinePresetModal.tsx:201` in both studios), step headers (`PipelinePanel.tsx:133` and `:134`), matches in `tools/regex/index.tsx:1132`, timeline in `VideoPreview.tsx:426` |
| A2 | File selection only by a `label` for an input with `display: none` | 2.1.1 | `ImagePreview.tsx:329` and `:363`, `VideoPreview.tsx:291` and `:322`, `BodyEditor.tsx:293` of API Tester, hash (`:404`) |
| A3 | Drag with mouse events only. The height of the diff table has no other way | 2.1.1, 2.5.7 | `ResultBanner.tsx:259`. The crop areas (`ImagePreview.tsx:414-440`, `VideoPreview.tsx:382-411`) also have number fields in `CropPanel`, but dragging them by touch probably does not work **[browser]** |
| A4 | Controls visible on hover only | 2.1.1, 2.4.7 | `time/index.tsx:69`, `HistorySidebar.tsx:182` (API Tester) and `:270` (API Diff). These also have no rule for keyboard focus |
| A5 | Overlays without role, focus handling or Escape | 2.1.2, 2.4.3, 4.1.2 | Table above |
| A6 | Text below 4.5:1 | 1.4.3 | `text-gray-400` on white 2.54:1, `text-gray-500` on `gray-100` 4.39:1, `dark:text-gray-500` on `gray-900` 3.67:1 and on `gray-800` 3.04:1, `emerald-600` 3.77:1, `green-600` 3.30:1, `orange-600` 3.56:1 on white |
| A7 | Borders of controls below 3:1 | 1.4.11 | `gray-300` on white 1.47:1, `gray-600` on `gray-800` 1.94:1 |
| A8 | Controls without a name, fields without a label | 1.3.1, 4.1.2 | See "Icon buttons" and "Fields" |
| A9 | Errors and progress not announced | 4.1.3 | `ErrorBanner`, `ResponseViewer`, progress bars in Burst Test and Video Studio |
| A10 | Selected or open state not announced | 4.1.2 | Segmented controls, tabs, `CollapsibleSection.tsx:28`, the 4 sections of `tools/api-burst-test/index.tsx:528-671`, cron (`:525`), response tabs |
| A11 | Missing focus ring | 2.4.7 | time and cron fields. For raw checkboxes with only a ring colour check the browser default **[browser]** |
| A12 | Help only in tooltips | 1.3.1, 2.1.1 | `OptionLabel` and `HelpCircle` icons of 12 to 14px, no way to open them by touch |
| A13 | Radio groups and language list without arrow keys | 4.1.2 | `components/ui/RadioGroup.tsx`, `components/common/LanguageSelector.tsx` |
| A14 | No reaction to reduced motion. Fixed in #60 | 2.3.3 (AAA) | Only the unused `App.css` had a rule |
| A15 | Targets below 24px | 2.5.8 | Clear search 16px, star in the sidebar 22px, help icons. Spacing may be enough for the exception **[browser]** |

Further points:

- 14 uses of font sizes from 9px to 11px in 7 files: `StorageManagerModal`, `Sidebar`, `BetaBadge`, `HistorySidebar` of API Tester, both studios, regex.
- Hard-coded texts: "Hash" and "HMAC" in hash, "Raw:" in url-parser and jwt-decoder (`:406`), "Domain" in `DomainPresetModal.tsx:120`, "Crop", "Resize" and "Rotate" in `PipelinePresetModal.tsx:227-237`, `alt="Preview"` in `ImagePreview.tsx:397`, "Thumbnail:" in `VideoPreview.tsx:469`.
- `animate-in`, `fade-in` and `zoom-in-95` are used in 3 files, but no plugin defines them. They have no effect.

## Work list

P1 blocks people or other issues, P2 is visible inconsistency, P3 is cleanup.

### #60 Tailwind CSS 4 and tokens

Done in v1.14.0, except the comparison of screenshots.

| P | Task |
|---|---|
| P1 | Add the tokens and the class based `dark` variant |
| P1 | Set a border colour on every `border` without one. Tailwind 4 uses the text colour as default: `AppLayout.tsx:62` and `:80`, `ToolHeader.tsx:20`, `json/index.tsx:323`, `ActionBar` in most tools |
| P1 | Check renamed classes: `rounded`, `rounded-sm`, `shadow-sm`, `outline-none`, `ring` |
| P1 | Global rule for reduced motion |
| P1 | Raise `build.target` in `apps/web/vite.config.ts` to the new minimum: Chrome 111, Edge 111, Safari 16.4, Firefox 128. It was Chrome 107, Edge 107, Safari 16, Firefox 104 (an earlier version of this audit said that it was not set). Name the new minimum in the release notes |
| P2 | Compare screenshots before and after: the default palette, placeholder colour and button cursor of Tailwind 4 differ. `index.css` keeps the old ones until #63 **[browser]** |
| P3 | Remove `App.css`, the `animate-in` classes and the font size exceptions |

The generated CSS of both versions was compared by reading it. No page was opened in a browser.

### #61 Shared components

Done in v1.15.0, except one key/value editor. All components exist and are used in enough places to prove them. Moved to #63: the shared key/value editor (the 4 editors of today have names now), the tabs and error box of `SidePanel` in api-diff, the height of the diff table by keyboard (A3), fields and options inside the tools that are still raw elements. Checked by component tests in jsdom, not in a browser or with a screen reader **[browser]**.

| P | Task |
|---|---|
| P1 | `Dialog`, `ConfirmDialog` and `Drawer` on `useDialog`, for the 9 overlays without it (A5) |
| P1 | `Button`, `IconButton` with required name, `CopyButton` (A8) |
| P1 | `Field` and `Input` with connected label, hint and error (A8, A11) |
| P1 | `ErrorBanner` with `role="alert"`, `Spinner` and `ProgressBar` with status (A9) |
| P1 | File selection as a real button (A2) |
| P2 | `SegmentedControl`, `Tabs`, `Disclosure` (A10), `RadioGroup` with arrow keys (A13), one `Checkbox` |
| P2 | One key/value editor, one history drawer, one preset dialog |
| P2 | Help that opens by click (A12) |
| P3 | `Badge` without gradient, `EmptyState`, remove unused components |

### #62 Home and shell

Done in v1.16.0. "Home and shell" in the guide describes the result. Checked by component tests in jsdom, not in a browser or with a screen reader **[browser]**.

| P | Task |
|---|---|
| P1 | Tools, search and groups on the first screen, text about the project below |
| P1 | Visible button for the command palette, results as `listbox` |
| P1 | Star visible without hover, all icon buttons named |
| P2 | Install prompt that covers nothing |
| P2 | Skip link, `dvh`, settings in the collapsed sidebar, texts of at least 12px |
| P2 | Clean categories in `tools/index.ts` |

### #63 Tools

At the end, remove the block marked `TEMPORARY` in `index.css`. Before that, make buttons that appear on hover only visible for touch (A4): the block keeps `hover:` active on touch devices for them.

Order by severity and shared code:

| P | Tools | Reason | State |
|---|---|---|---|
| P1 | api-tester, api-diff | A1, A4, A5, nameless primary action on mobile | Done in v1.19.0 |
| P1 | image-studio, video-studio | A1, A2, A3, A5, 2 copies of every panel | Open |
| P1 | time, cron | A4, A11, labels | Done in v1.17.0 |
| P1 | regex | A1, labels, raw checkboxes and radio buttons, presets without Escape | Done in v1.17.0 |
| P1 | hash | A2, labels, native selects | Done in v1.18.0 |
| P2 | api-burst-test | A10, selected state in 3 solid colours, run bar above the URL, `rounded-xl`, width | Done in v1.19.0 |
| P2 | string-length | Dialog, place of the error | Done in v1.17.0 |
| P2 | password, uuid | Place of the primary action, own error box | Done in v1.18.0 |
| P2 | json, yaml, diff | Place of options, errors and downloads, two columns at `lg` | Done in v1.17.0 |
| P3 | url, base64, url-parser | Mostly replacing classes and copy buttons | Done in v1.17.0 |
| P3 | jwt-decoder, jwt-encoder | Mostly replacing classes and copy buttons | Done in v1.18.0 |
| P3 | curl-parser | Mostly replacing classes and copy buttons | Done in v1.19.0 |
| P3 | sql, properties-yaml | Large drop area instead of `file` of `EditorPanel` | Done in v1.18.0 |

The finished groups were checked by component tests in jsdom, not in a browser or with a screen reader **[browser]**. The colours of the regex groups are still fixed values in `EditorPanel.tsx`, because no token has 8 different ones.

The ads were moved in #66, after this audit: the tables above show their place before. The rule is in "Ads" in the guide, and these tasks must keep it. They also have to keep the fixed heights of the result areas, which keep the ad in its place.

HTTP methods have the colours of the status tokens since v1.19.0, always with their name (`MethodBadge`). The key/value editor that #61 moved here is one component now.

### #64 Automatic checks

| P | Check |
|---|---|
| P1 | `contrast.mjs` in CI |
| P1 | No palette classes, hex values or font sizes below 12px in `.tsx` files |
| P1 | No raw `<button>`, `<select>` or `fixed inset-0` outside `src/components`, with a list of exceptions that only gets shorter |
| P2 | Names of controls and fields, roles and dialogs, in component tests |
| P2 | `onClick` on `div`, `span`, `li` and `tr`, except on backdrops |
| P2 | Screenshots at 320px and 1440px in both themes, no horizontal scrolling |
| P3 | Hard-coded texts in JSX |

Development packages are allowed for these checks if they are maintained and needed. Prefer a small ESLint rule of our own where it is enough, for example for palette classes, raw elements and `onClick` on a `div`.
