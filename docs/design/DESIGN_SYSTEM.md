# Design system of apps/web

This guide decides how the UI of tools.yowu.dev looks and behaves. It wins over design skills, over older documents and over existing code. "Automatic checks" says which rules lint and tests enforce.

## Status

As of v1.20.0 the code has all parts of this guide:

| Part | In the code | Comes with |
|---|---|---|
| Colour tokens, dark overrides, reduced motion rule | Yes, in `src/index.css`, used everywhere. No component has a class of the Tailwind palette | Done in #60, used from #61 to #63 |
| Tailwind 4 names (`rounded-sm` = 4px, `shadow-xs`, `pointer-coarse:`) | Yes | Done in #60 |
| Defaults of Tailwind 4, see "Defaults of Tailwind" | Yes. The ones of Tailwind 3 are gone | Done in #63 (v1.20.0) |
| `Button`, `IconButton`, `CopyButton`, `Field`, `Input`, `SegmentedControl`, `Tabs`, `Dialog`, `ConfirmDialog`, `Drawer`, `Menu`, `Disclosure`, `Badge`, `EmptyState`, `Spinner`, `ProgressBar`, `HelpTip`, `MethodBadge` | Yes, in `src/components/ui` | Done in #61, used in all tools in #63 |
| `Select`, `Checkbox`, `RadioGroup`, `Tooltip`, `ErrorBanner`, `IssueList`, `ActionBar`, `EditorPanel`, `ResultPanel`, `ToolHeader`, `useDialog` | Yes, as described below | Done in #61 |
| `Notice`, `PresetDialog`, `HistoryDrawer` | Yes, in `src/components/common` | Done in #61 |
| `StudioLayout`, `StudioPanel`, `PipelineStep`, `PipelinePresetDialog`, `MediaPanel`, `PictureFrame`, `CropOverlay`, `CropSettings`, `ResizeSettings`, `FileNameFields` | Yes, in `src/components/studio` | Done in #63 (v1.20.0) |
| `Slider`, `isLabelHidden` of `Switch` | Yes, in `src/components/ui` | Done in #63 (v1.20.0) |
| `Panel`, `Switch`, `file` of `EditorPanel` | Yes, as described below | Done in #63 (v1.17.0) |
| `KeyField`, `NumberField`, `GeneratedList`, `GenerateButton`, `onFile` of `file` | Yes, as described below | Done in #63 (v1.18.0) |
| `KeyValueEditor`, `KeyValueTable`, `RequestBar`, `RunButton`, `AllowedOrigins`, `CodeView`, `PlainText` | Yes, in `src/components/common` | Done in #63 (v1.19.0) |
| Home and app shell as described | Yes, in `src/components/home` and `src/components/layout` | Done in #62 |
| Place of the ads as described | Yes, in all tools | Done in #66 (v1.16.1) |
| Page patterns in the tools | Yes, in all tools | Done in #63 (v1.17.0 to v1.20.0) |
| Automatic checks | Yes, see "Automatic checks" | Done in #64 |

Update this table when an issue is done.

`pnpm dev:web` shows all shared components in all states at `/dev/components/`, and `/dev/components/?open=dialog` opens an overlay directly. The page is not in the build. Add new components and states there (`src/components/dev/ComponentsPage.tsx`).

## Principles

1. The tool comes first. Input, main action and result come before explanations.
2. The same thing looks the same everywhere. A tool never has its own button, field or dialog.
3. Neutral surfaces and 1px borders separate areas. Colour means something: action, selection, focus or status.
4. Dense but readable. Controls are compact with a mouse and grow for touch. Text does not shrink.
5. Everything works by keyboard, by touch and in both themes.
6. Input is never lost: errors keep it, and actions that delete something ask first or can be undone.

Fixed decisions: NanumSquareNeo and Pretendard, lucide icons, blue as brand colour, class based dark mode. Do not add UI, icon or animation libraries.

Both fonts are cut into slices in `apps/web/src/assets/fonts/`, and a browser loads only those that have a character of the page (`unicode-range` in `src/fonts.css`). `apps/web/scripts/build-fonts.py` writes the slices and the CSS: do not edit them by hand.

Browsers: since v1.14.0 the minimum is Chrome 111, Edge 111, Safari 16.4 and Firefox 128, as Tailwind 4 requires. `build.target` in `apps/web/vite.config.ts` has the same versions (before: Chrome 107, Edge 107, Safari 16, Firefox 104). It changes only the syntax, it adds no missing APIs. Do not use CSS or APIs that need newer ones without a fallback.

## Colour tokens

`apps/web/src/index.css` defines each token as `--color-<name>` in `@theme` and overrides the same variable in `.dark`. A class such as `bg-surface` works in both themes without `dark:`.

```css
@custom-variant dark (&:is(.dark, .dark *));
@theme static {
  --color-surface: #ffffff;
}
.dark {
  --color-surface: #1f2937;
}
```

Values are hex on purpose: the default palette of Tailwind 4 uses other values, so references to it could change the ratios below. `static` keeps tokens that no class uses yet. The variant has `:is()`, not `:where()`: a `dark:` class must win over `hover:` and other states without `dark:`, as in Tailwind 3. For the same reason a `group-hover:` class needs a `dark:group-hover:` class next to a `dark:` class for the same property.

**Colour scheme.** `apps/web/index.html` sets `color-scheme` to `light` or `dark` with the class of the theme, before the stylesheet and React are loaded. The browser then draws scrollbars, the date picker, ranges, the lists of native selects and the background of fields without a class in the colours of the theme. Tokens do not depend on it, so the ratios below stay. Do not colour scrollbars. Ads keep `light` (`.adsbygoogle` in `index.css`): a frame whose scheme differs from that of the page gets an opaque white background.

`src/lib/designTokens.test.ts` fails if the table and `index.css` differ. Change both together.

"Replaces" is the palette class for which the token stands, to convert older code or examples. Do not use palette classes: Tailwind still has them, with other values than before v1.20.0.

| Token | Light | Dark | Use | Replaces |
|---|---|---|---|---|
| `canvas` | `#f9fafb` | `#111827` | Page background | `bg-gray-50 dark:bg-gray-900` |
| `surface` | `#ffffff` | `#1f2937` | Panels, fields, dialogs, menus | `bg-white dark:bg-gray-800` |
| `surface-muted` | `#f3f4f6` | `#18212f` | Panel headers, tracks, read-only areas | `bg-gray-100 dark:bg-gray-900` |
| `surface-hover` | `#e5e7eb` | `#374151` | Hover of rows and neutral buttons | `bg-gray-200 dark:bg-gray-700` |
| `surface-selected` | `#eff6ff` | `#172554` | Selected option, row or page | `bg-blue-50 dark:bg-blue-950` |
| `foreground` | `#111827` | `#f3f4f6` | Main text | `text-gray-900 dark:text-gray-100` |
| `muted` | `#4b5563` | `#b0b7c3` | Secondary text, placeholders, icons | `text-gray-600 dark:text-gray-300` |
| `link` | `#1d4ed8` | `#93c5fd` | Links, text of a selected option | `text-blue-700 dark:text-blue-300` |
| `line` | `#e5e7eb` | `#374151` | Decorative borders and dividers | `border-gray-200 dark:border-gray-700` |
| `control` | `#7b8290` | `#8b93a1` | Borders of fields, checkboxes and outlined buttons | `border-gray-500 dark:border-gray-400` |
| `primary` | `#2563eb` | `#2563eb` | Fill of the primary button | `bg-blue-600` |
| `primary-hover` | `#1d4ed8` | `#1d4ed8` | Its hover | `hover:bg-blue-700` |
| `on-primary` | `#ffffff` | `#ffffff` | Text on `primary` and `danger` | `text-white` |
| `accent` | `#2563eb` | `#60a5fa` | Border of a selected option, checked box, progress | `blue-600 dark:blue-400` |
| `on-accent` | `#ffffff` | `#111827` | Check mark on `accent` | `text-white dark:text-gray-900` |
| `focus` | `#2563eb` | `#60a5fa` | Focus ring only | `ring-blue-600 dark:ring-blue-400` |
| `danger` | `#b91c1c` | `#b91c1c` | Fill of a destructive or stop button | `bg-red-700` |
| `danger-hover` | `#991b1b` | `#991b1b` | Its hover | `hover:bg-red-800` |
| `danger-text` | `#b91c1c` | `#fca5a5` | Error text, removed lines | `text-red-700 dark:text-red-300` |
| `danger-surface` | `#fef2f2` | `#450a0a` | Error box | `bg-red-50 dark:bg-red-950` |
| `danger-border` | `#dc2626` | `#f87171` | Border of an error box or invalid field | `border-red-600 dark:border-red-400` |
| `success-text` | `#166534` | `#86efac` | Success text, added lines | `text-green-800 dark:text-green-300` |
| `success-surface` | `#f0fdf4` | `#052e16` | Success box | `bg-green-50 dark:bg-green-950` |
| `success-border` | `#16a34a` | `#22c55e` | Its border | `border-green-600 dark:border-green-500` |
| `warning-text` | `#92400e` | `#fcd34d` | Warning text | `text-amber-800 dark:text-amber-300` |
| `warning-surface` | `#fffbeb` | `#451a03` | Warning box | `bg-amber-50 dark:bg-amber-950` |
| `warning-border` | `#d97706` | `#f59e0b` | Its border | `border-amber-600 dark:border-amber-500` |
| `info-text` | `#1e40af` | `#bfdbfe` | Note text | `text-blue-800 dark:text-blue-200` |
| `info-surface` | `#eff6ff` | `#172554` | Note box | `bg-blue-50 dark:bg-blue-950` |
| `info-border` | `#2563eb` | `#60a5fa` | Its border | `border-blue-600 dark:border-blue-400` |
| `inverse` | `#111827` | `#f3f4f6` | Tooltip | `bg-gray-900 dark:bg-gray-100` |
| `on-inverse` | `#ffffff` | `#111827` | Text in a tooltip | `text-white dark:text-gray-900` |
| `code-string` | `#047857` | `#6ee7b7` | Strings | `text-emerald-700 dark:text-emerald-300` |
| `code-number` | `#7e22ce` | `#d8b4fe` | Numbers | `text-purple-700 dark:text-purple-300` |
| `code-keyword` | `#c2410c` | `#fdba74` | Booleans, keywords | `text-orange-700 dark:text-orange-300` |
| `match` | `#fef08a` | `#713f12` | Search match | `bg-yellow-200 dark:bg-yellow-900` |
| `match-current` | `#fdba74` | `#9a3412` | Current search match | `bg-orange-300 dark:bg-orange-800` |
| `mark-1` | `#bfdbfe` | `#1e3a8a` | Group 1 of a match in regex, and so on up to 8 | `bg-blue-200 dark:bg-blue-900` |
| `mark-2` | `#bbf7d0` | `#14532d` | Group 2 | `bg-green-200 dark:bg-green-900` |
| `mark-3` | `#fef08a` | `#713f12` | Group 3 | `bg-yellow-200 dark:bg-yellow-900` |
| `mark-4` | `#e9d5ff` | `#581c87` | Group 4 | `bg-purple-200 dark:bg-purple-900` |
| `mark-5` | `#fce7f3` | `#831843` | Group 5 | `bg-pink-100 dark:bg-pink-900` |
| `mark-6` | `#c7d2fe` | `#312e81` | Group 6 | `bg-indigo-200 dark:bg-indigo-900` |
| `mark-7` | `#fecaca` | `#7f1d1d` | Group 7 | `bg-red-200 dark:bg-red-900` |
| `mark-8` | `#fed7aa` | `#7c2d12` | Group 8 | `bg-orange-200 dark:bg-orange-900` |

"Replaces" names the nearest palette class. For `surface-muted`, `muted` and `control` in dark mode and `control` in light mode it is not the same colour.

Rules:

- Keys in code use `foreground`, `null` uses `muted`. Text inside a match always uses `foreground`.
- `primary` is for the one primary action. A selected option uses `surface-selected`, `link` and an `accent` border. In dark mode `primary` has only 2.84:1 against `surface`, so it never marks a state.
- `line` has too little contrast to show where a control is. Use `control` for that.
- Status is never shown by colour alone: add an icon, a sign (`+`, `-`) or a word.
- `mark-1` to `mark-8` only tell parts of a text apart. They have no meaning, so the parts must also be listed, as `MatchPanel` does with the groups.
- HTTP methods use the status tokens, always with the name of the method: GET `success`, POST `info`, PUT and PATCH `warning`, DELETE `danger`, all others neutral (`muted` on `surface-muted`). They have no tokens of their own.
- Do not reduce the contrast of text with opacity. Disabled controls are the only exception.

### Allowed pairs

Contrast by WCAG 2, light / dark. Text needs 4.5:1, borders of controls and focus rings 3:1. Text may only be used on the backgrounds listed for it.

| Front | canvas | surface | surface-muted | surface-hover | surface-selected |
|---|---|---|---|---|---|
| `foreground` | 16.98 / 16.12 | 17.74 / 13.34 | 16.12 / 14.71 | 14.33 / 9.37 | 16.30 / 13.35 |
| `muted` | 7.23 / 8.79 | 7.56 / 7.27 | 6.87 / 8.02 | 6.10 / 5.11 | 6.94 / 7.28 |
| `link` | 6.41 / 9.84 | 6.70 / 8.14 | 6.09 / 8.98 | 5.41 / 5.72 | 6.16 / 8.15 |
| `danger-text` | 6.19 / 9.35 | 6.47 / 7.73 | 5.88 / 8.53 | 5.23 / 5.43 | not allowed |
| `control` (3:1) | 3.70 / 5.73 | 3.86 / 4.74 | 3.51 / 5.23 | 3.12 / 3.33 | 3.55 / 4.75 |
| `accent`, `focus` (3:1) | 4.95 / 6.98 | 5.17 / 5.77 | 4.70 / 6.37 | 4.17 / 4.05 | 4.75 / 5.78 |

| Status | text on its surface | text on `surface` | `foreground` on its surface | border on its surface | border on `surface` |
|---|---|---|---|---|---|
| danger | 5.91 / 8.51 | 6.47 / 7.73 | 16.22 / 14.67 | 4.41 / 5.84 | 4.83 / 5.31 |
| success | 6.81 / 10.62 | 7.13 / 10.45 | 16.95 / 13.54 | 3.15 / 6.54 | 3.30 / 6.44 |
| warning | 6.84 / 10.39 | 7.09 / 10.18 | 17.11 / 13.61 | 3.07 / 6.97 | 3.19 / 6.83 |
| info | 8.01 / 10.34 | 8.72 / 10.33 | 16.30 / 13.35 | 4.75 / 5.78 | 5.17 / 5.77 |

| Pair | Light | Dark |
|---|---|---|
| `on-primary` on `primary` / `primary-hover` | 5.17 / 6.70 | 5.17 / 6.70 |
| `on-primary` on `danger` / `danger-hover` | 6.47 / 8.31 | 6.47 / 8.31 |
| `on-accent` on `accent` | 5.17 | 6.98 |
| `on-inverse` on `inverse` | 17.74 | 16.12 |
| `code-string` on `surface` / `surface-muted` | 5.48 / 4.98 | 9.63 / 10.62 |
| `code-number` on `surface` / `surface-muted` | 6.98 / 6.35 | 8.30 / 9.16 |
| `code-keyword` on `surface` / `surface-muted` | 5.18 / 4.71 | 8.70 / 9.60 |
| `foreground` on `match` / `match-current` | 15.24 / 10.52 | 7.88 / 6.64 |
| `foreground` on `mark-1` to `mark-8` | 4.5 or more | 4.5 or more |

`node docs/design/contrast.mjs` reads the token table above and checks all of these pairs. `pnpm test`, also in the deploy workflow, runs the same pairs with the values of `index.css`: `src/lib/designTokens.test.ts` fails if a token is too light or too dark for a pair.

### Defaults of Tailwind

Tailwind 4 decides what an element without classes looks like. The shared components set all of this, so it matters only for something new:

- A border has the colour of the text: every `border` needs a colour next to it (`border-line`).
- A button has the normal mouse pointer (`cursor-pointer`), a field has no background and no border.
- `hover:` has no effect on touch devices.
- A table cell has no padding.

## Type

| Class | Size / line | Use |
|---|---|---|
| `text-xs` | 12 / 16 | Badges, counters, hints, table headers. The smallest size allowed |
| `text-sm` | 14 / 20 | Controls, labels, tables, code, body text in tools |
| `text-base` | 16 / 24 | Body text of help and text pages, fields on touch devices |
| `text-lg` | 18 / 28 | Dialog title |
| `text-xl` | 20 / 28 | `h1` of a tool |
| `text-2xl` | 24 / 32 | `h1` of the home page, one large result value |

- Weights: 400 text, 500 controls and labels, 600 headings. No other weights.
- Section headings (`h2`) in a tool are `text-sm font-semibold`. No uppercase and no letter spacing: they do nothing for Korean, Japanese and Chinese.
- `font-mono` for input and output of tools, URLs, tokens and hashes. `tabular-nums` for changing numbers.
- Fields have `pointer-coarse:text-base`. Safari on iOS zooms into fields with a smaller font.
- Running text has at most `max-w-prose`.

## Space, shape and size

| Property | Values |
|---|---|
| Spacing | 4px steps: `1` inside a group of icons, `2` between controls, `3` inside panels, `4` between panels, `6` between page sections |
| Page padding | `p-4 md:p-6` |
| Radius (Tailwind 4 names) | `rounded-sm` 4px badge and checkbox, `rounded-md` 6px control, `rounded-lg` 8px panel and dialog, `rounded-full` switch, range and spinner only |
| Border | 1px. 2px only for the drop area of a file |
| Elevation | None on the page. Menu, select list and tooltip: border and `shadow-lg`. Dialog and drawer: border and `shadow-xl` |
| Icons | 16px (`size-4`) in controls, 20px (`size-5`) in the header of the app, 24px in empty states. `aria-hidden` next to text |

Do not put a panel into a panel. Use a heading and a divider.

### Control height

| Size | Mouse | Touch | Use |
|---|---|---|---|
| `md` | 36px `min-h-9` | 44px `pointer-coarse:min-h-11` | Default for buttons, fields, selects, tabs |
| `sm` | 32px `min-h-8` | 44px for main actions, else at least 32px | Panel headers, table rows, dense option bars |

These are minimum heights: a button with a long Spanish text wraps and grows. Fields and icon buttons have a fixed height.

- All controls in one row have the same height. No `mt-*` to line up a button with a field: put both into a grid with aligned ends.
- No target is smaller than 24 x 24px (WCAG 2.2, 2.5.8), also inside tables.
- 44px is required on touch for: primary action, copy and download of the main result, menu, close, file selection, navigation.

### Width and breakpoints

| Name | Class | Tools |
|---|---|---|
| Narrow | `max-w-3xl` | One small form: time, cron |
| Medium | `max-w-5xl` | One column with input and result |
| Wide | `max-w-[90rem]` | Two panels side by side, viewers, request tools |
| Full | none | Studio |

`width` in `src/tools/index.ts` must match.

Breakpoints are those of Tailwind: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. The smallest supported width is 320px. The open sidebar takes 288px from `lg` on, so at 1024px a tool has only 736px. Use container queries inside tools, or `xl`, for a layout with two columns.

### Layers

| z-index | Layer |
|---|---|
| 10 | Sticky bars and handles inside the page |
| 20 | Backdrop of the navigation |
| 30 | Navigation |
| 40 | The prompt for a new version |
| 50 | Dialog or drawer with its backdrop |
| 60 | Menu and select list, also inside a dialog |
| 70 | Tooltip, skip link while it has the focus |

Use only these values. Toasts keep the value of the library `sonner`.

### Motion

- Only colours change on hover and focus: `transition-colors duration-150`. No movement, scaling, pulsing or gradients.
- A drawer may slide for 200ms. Dialogs and menus appear at once.
- Movement that shows waiting is allowed: spinner and progress bar.
- With `prefers-reduced-motion: reduce` there are no transitions and no smooth scrolling. A spinner becomes a static icon next to its text. `index.css` has the global rule. It stops the `animate-*` classes of Tailwind, so add any other endless animation to its list. Scrolling by script takes its `behavior` from `getScrollBehavior()` in `src/lib/motion.ts`.

## Components

Rules for all controls:

- Focus: `focus-visible:outline-2 outline-offset-2 outline-focus`. Never remove the outline without a replacement. Sticky bars must not cover the focused element.
- Disabled: `disabled`, 50% opacity, no hover. If the reason is not obvious, say it next to the control. An action that starts work stays enabled and explains what is missing.
- Loading: the control keeps its width, shows a spinner with text, has `aria-busy` and ignores further clicks.
- Names: visible text or `aria-label`. `title` or a tooltip alone is not a name for touch users.
- A clickable thing is a `button` or `a`, never a `div`. A row that opens something contains a button that fills it, next to its other buttons.
- Nothing appears on hover only. Secondary actions are always visible in `muted`.

### Button

| Variant | Look | Use |
|---|---|---|
| `primary` | `bg-primary text-on-primary` | The one main action of the page or dialog |
| `secondary` | `bg-surface border-control text-foreground` | Other actions |
| `ghost` | No border, `text-muted`, hover `surface-hover` | Actions in headers and rows |
| `danger` | `bg-danger text-on-primary` | Confirm deletion, stop running work |

Sizes `sm` and `md`. `type="button"` unless it submits. Icon before the text.

- Do: name the action with a verb. Keep the text on mobile for the primary action.
- Don't: give an action its own colour because it opens another tool. Use `secondary`, with the external icon only if it opens a new tab.

### IconButton and CopyButton

Square, `ghost`, `sm` or `md`, required `label` that becomes `aria-label` and `title`. It is the `title` of the browser, not our `Tooltip`: the text only repeats the name, and dozens of tooltips in tables would each need their own listeners. `CopyButton` copies, shows a check for 2 seconds and announces the result through the toast. It is disabled without a value and reports a failure. `hasText` shows its label.

- Do: use icons without text only for copy, close, delete, reset, share, search, menu and previous or next.
- Do: name what is copied if there are several copy buttons: `label` with `common.copyItem` ("Copy Host").
- Don't: hide the text of any other button on mobile.

### Field, Input and Textarea

`Field` connects label, control, hint and error (`htmlFor`, `aria-describedby`, `aria-invalid`). Label above the control, hint below, the error replaces the hint.

- Look: `bg-surface border-control rounded-md px-3 text-sm`, placeholder in `muted`. Invalid: `border-danger-border`.
- A placeholder shows an example. It never replaces the label. In a table of fields each field has an `aria-label` with its column.
- Numbers: check on blur, not while typing. Do not silently replace what the user typed: show the limits. `NumberField` does this for numbers from `min` to `max`: a valid number applies at once, any other leaves the last valid one in use. It takes whole numbers, with `hasDecimals` also others. `error` is for a valid number that does not fit another setting. The unit stands in the label: "Timeout (sec)".
- Secrets have `type="password"` with a button that shows them, and `autocomplete="off"`.
- `KeyField` is the field for a secret key. Below it stands the switch "Remember the key in this browser", off by default, with a line that says what happens to the key. It takes `keyMemory` of `useToolState`, which needs `keyField`. `isMultiline` also takes PEM text; a public key is not hidden. Buttons for the key, such as copy, go into `actions`.
- A help icon next to a label is a `HelpTip` (`help` of `Field`, `RadioGroup` and `CheckboxWithLabel`): a button of 24px, because an `IconButton` would make the row of the label higher. It opens the explanation also by click and stands outside the `<label>`. Information needed to use a field is a visible hint, not a tooltip.

### Forms

- `type`, `inputMode` and `autocomplete` match the value. `Input` lets the browser fill in nothing: no field of the tools is something it knows about the user.
- Fields for code, tokens and URLs have `isCode`: no spell check, no capital letter, no correction. Editors (CodeMirror) have this by default.
- Pasting is never blocked. `trimsPaste` removes spaces around a pasted URL, token or time, where they can never be meant. Secret keys are not trimmed.
- Enter runs the main action of a single-line form, Ctrl+Enter or ⌘Enter that of a text area or an editor, whose text it never changes. Enter does nothing while an input method composes (`isComposing`). The URL bar of the API Burst Test is no such form: Enter must not start a load test.
- After a failed submit, the first invalid or missing field gets the focus.
- Every field has a connected label: `Field`, `label` of a shared component, or `aria-label` in a table of fields.

### Select

The shared `Select` for all lists of options. Up to 4 short options: `SegmentedControl`. Keyboard: arrows, Home, End, Enter, Escape, typing. Needs a label from `Field` or `label`, then its name is label and value. Don't use a native `<select>` next to it.

### SegmentedControl

One of 2 to 4 options that change the result at once, such as encode and decode. `role="group"` with a name, buttons with `aria-pressed`. Selected: `bg-surface-selected text-link border-accent`. Not selected: `bg-surface text-muted border-control`. It wraps on mobile, so the buttons stand 4px apart instead of sharing borders. It replaced `ModeToggle`.

### Tabs

Switch between views of the same result (body and headers, summary and details). `tablist`, `tab`, `tabpanel`, one tab stop, arrows move, underline in `accent`. Don't use tabs for options that change the result.

### Checkbox, Radio and Switch

- Checkbox: an option that is on or off. Box 16px, `border-control`, checked `bg-accent`. The label belongs to the target.
- Radio: one of several options with explanations. One tab stop, arrows move. The group has a visible label.
- Switch: only for turning a step or feature on, `role="switch"` with its visible label as name. The knob stands left when off and right when on, so the state does not depend on colour. `isLabelHidden` is only for a switch next to a title with the same text.
- Always the shared component, never a styled raw input.

### Slider

For a value that is found by trying: a position in a video, the quality of an image. `onChange` gets the value once, at the end of a drag or when the key is released, because it writes the storage. `onDrag` gets every value, for example to move the preview. A small state can be written there too, if the result has to follow at once (length in password, depth of the tree in json). `keyStep` is what an arrow key changes, page up and down change 10 times as much. Next to a slider stands the exact value, as a field if the user may need it.

### Panel and ActionBar

`Panel`: `bg-surface border-line rounded-lg`, optional header in `surface-muted` with `h2` (`headingLevel={3}` inside a section) and a short state (`summary`, such as a `Badge`) on the left and actions of size `sm` on the right. The content has `p-3`; `contentClassName` replaces it, for example for a table that scrolls inside. `ActionBar` holds options on the left (`children`) and buttons on the right (`actions`) and wraps on small screens. Not sticky.

### EditorPanel and ResultPanel

Label in the header, connected with the editor. Copy and download in the header of the result. Tab must be able to leave the editor: Escape, then Tab. The state is shown by an icon and text, not only by the colour of the border. Size changes by drag also work with arrow keys.

- `file` of `EditorPanel` adds the button "Choose File" to the header, with accepted types and limit as `title`. The whole panel accepts a dropped file and shows an `accent` outline meanwhile. Dragged text still goes to the position of the pointer. The logic is in `useFileLoader`. With `onFile` instead of `onLoad` the tool gets the file itself, of any type: hash then shows it in a panel of the same height, with buttons to change and remove it.
- `download` of `ResultPanel` adds the download button.
- Text in a highlighted range uses `foreground`.

`ResizablePanels` puts two panels side by side from `xl` on, with a handle between them: at `lg` the open sidebar leaves too little room for two panels.

### RequestBar, RunButton and AllowedOrigins

`RequestBar` has the method, the address and the main action of a request tool in one row, on small screens the action below. `error` stands under the address. `RunButton` is its `action`: `primary`, and `danger` with "Stop" while the work runs. It is one element for both, so it keeps the focus, and never disabled: `onRun` moves the focus to what is missing and says so there. The tool adds the shortcuts: Ctrl+Enter or ⌘Enter runs, Escape stops.

`AllowedOrigins` lists the addresses for which the user has allowed the extension and removes them again. API Tester and API Diff use the extension only for these.

### CodeView, PlainText and JsonTreeView

They show text that the user only reads, and fill a parent with a height. `CodeView` colours JSON and YAML, `PlainText` draws only the visible lines, `JsonTreeView` opens and closes parts of JSON. `marks` highlights lines of the tree, as API Diff does with differences. The highlight is only a colour, so the same information must also stand in text.

### KeyValueEditor and KeyValueTable

`KeyValueEditor` edits parameters, headers and form fields: one row per pair, with a checkbox if the rows have `enabled`. The value stands below the name until the editor is 20rem wide. `keyLabel` names the first column, `createItem` makes a new row, which gets the focus, and `limit` says why no more rows can be added.

`KeyValueTable` shows pairs that the user reads and copies. It has no border: put it into a `Panel` with `contentClassName="p-0"`. `formatRow` adds a copy button to every row, named with its key, and a button that opens JSON in the JSON Viewer. A web address becomes a link. `warning` stands in place of a value that cannot be shown.

### Dialog, ConfirmDialog, Drawer

Built on `useDialog`: `role="dialog"`, `aria-modal`, name from its title, focus moves in and returns, Tab stays inside, Escape and backdrop close it. Title and close button on top, actions at the bottom right with the primary one last. On mobile it leaves 16px at the sides and its content scrolls.

- Widths: `max-w-md` for questions, `max-w-2xl` for lists and forms.
- `ConfirmDialog` for deleting several things or losing work: names what is lost, focus starts on cancel, the danger button repeats the verb. No `window.confirm` and no button that has to be clicked twice.
- `Drawer` from the right for history, from the left for navigation.
- `ShareModal` names secrets in the data, never their values. "Copy without secrets" is then the primary action, "Copy with secrets" is `secondary`, and the focus starts on the dialog, so that Enter shares nothing.
- Deleting one item needs no question if the toast offers undo.
- Saved presets use `PresetDialog`, lists of earlier requests `HistoryDrawer` with `HistoryRow`. Both ask before they delete everything.

### Menu

For 2 or more secondary actions. `role="menu"`, `aria-expanded` on the trigger, arrows move, Escape closes and returns the focus. The button shows an icon, or with `hasText` its label if the actions belong to one subject ("Send to API Diff"). If it contains settings instead of actions, it is a small dialog without `role="menu"`.

### Tooltip

Short extra text for hover and keyboard focus. `bg-inverse text-on-inverse text-xs`. Escape hides it. Never the only place for something the user must know, because touch does not show it. Only `HelpTip` opens it by tap. Around something that is not a control, such as a `Badge`, set `isFocusable`: otherwise the keyboard cannot reach it.

### Badge

`text-xs rounded-sm px-1.5`, neutral or one status colour. For counts, versions, states and HTTP methods (`MethodBadge`, colours: see the rules for tokens). No gradient, no animation.

### Disclosure

A button with chevron and `aria-expanded` that shows a section. Heading level fits the page. Use it for advanced options, not for the main input. Controls that belong to the section, such as clear, go into `actions` next to the button, never into it. The steps of the studios use `PipelineStep`, a `Disclosure` with a `Switch`: a step opens when it is switched on, and its settings cannot be changed while it is off.

### Parts of a studio

- `StudioLayout` is the page: preview and ad on the left, panel on the right from `xl` on, else below. From `xl` each column scrolls by itself.
- `StudioPanel` has the number of the steps that are on, presets and reset in its header, the steps, and `footer` for the export button with its progress and error. On small screens the footer sticks to the bottom of the screen as long as the panel is visible.
- `MediaPanel` is the drop area, and the preview once a file is open. The tool gets every dropped file and says why it cannot open one. `PictureFrame` shows an image or a video as large as it fits, turned and flipped. Both have the same height in all states, so that the ad below stays.
- `CropOverlay` is the selection on the picture. It works with pointer events and the arrow keys, its corners are buttons of 24px (44px for touch) named by their place on the screen. It calls `onChange` once per drag. `CropSettings` has the same values as fields.
- Handles and text on a picture are white with a black edge, because the picture can have any colour. These and the backdrops of overlays (`bg-black/50`) are the only places without tokens.
- `ResizeSettings` and `FileNameFields` are steps that both studios have. One action of the user makes one `onChange`.

### Empty, loading and error

| State | Look | Behaviour |
|---|---|---|
| Empty | Text in `muted`, optional 24px icon, one action such as "Example" | Says what to do. Keeps the size of the later result |
| Loading | `Spinner` with text after 300ms, `ProgressBar` if the share is known | `role="status"`. Work over 1 second can be cancelled |
| Error of a field | Text below the field | `aria-invalid`, says how to fix it |
| Error of the input or a request | `ErrorBanner` directly above the result | `role="alert"`, input stays. `details` (what to do) is visible, `technicalDetails` can be opened |
| Partial or old result | `Notice`, a `warning` box | Says what is missing |
| Older result while the next one is calculated | Its controls are disabled, no count, no marks in the text, "Processing..." after 500ms (`MatchPanel` in regex) | No copy. Never says "nothing found" before the work has ended |
| Work stopped after a time limit | `ErrorBanner` in place of the result, below it `secondary` "Try again" | Names the reason and how to fix it. A change of the input starts again by itself |
| Notes about parts of a result | `IssueList` below the result: `warning` box, or `danger` if a part has an error | `aria-live="polite"`. Names the line or part, shows at most 20 and counts the rest |
| Success | Result itself, toast for copy, save and share | No box |

Toasts are for confirmations. Never put an error only into a toast if the user has to act on it.

## Page patterns

Order for all tools: `ToolHeader`, work area, `ToolInfoSection` with help. The table below gives the order inside the work area. `ToolHeader` has the `h1`, one line of description and share and reset. Reset clears input only after a question or with undo.

| Pattern | Tools | Options | Primary action | Result and errors |
|---|---|---|---|---|
| Converter | url, base64, yaml, properties-yaml, sql, hash, jwt-encoder | `ActionBar` between input and result | None if it converts while typing. Copy of the result is `secondary` | Below the input, or to its right from `xl` for Wide. Error above the result |
| Generator | uuid, password | Panel on top | "Generate" at the end of the options | Below, copy per row and copy all in the header |
| Viewer | json, diff, jwt-decoder, url-parser, curl-parser, string-length, regex, time, cron | `ActionBar` of the result, because options change the view | None | Next to or below the input. Search, copy and download in the header of the result |
| Request | api-tester, api-diff, api-burst-test | Below the URL, in disclosures | "Send" or "Run" at the right end of the URL row, turns into "Stop" (`danger`) | To the right from `xl`, else below. `ErrorBanner` in place of the response |
| Studio | image-studio, video-studio | Steps in the right panel, each a `Disclosure` with a `Switch` | "Export" at the bottom of the panel, always visible | Preview on the left. Progress and cancel at the export button |

- The input is empty at the start and offers "Example" where a format is expected.
- A generator has `GenerateButton` (primary, also Ctrl+Enter) and shows its values with `GeneratedList`: one row per value with a copy button and an optional `Badge`, "Copy All" in the header. The list scrolls inside.
- From `xl` the Wide converters (yaml, properties-yaml, sql) have the input with its `ActionBar` in the left column and the result in the right one. The result column has one height for all states: `ErrorBanner` (`shrink-0`) above the panel (`min-h-24 flex-1`).
- The file selection is a button in the header of the input, and the whole input accepts a dropped file. A large drop area is only for the studio.
- Shortcuts are listed in tooltips and in the help. They never are the only way.
- Links to other tools ("Open in ...") are `secondary` buttons in the header of the result.

### Ads

One ad per tool page, none on the home page, always the component `GoogleAdsenseBlock`. The owner decided the rule in #66 and follows the figures of AdSense since then.

**Place.** The ad never stands between the primary action and its error or result.

| Layout | Place |
|---|---|
| Input and result side by side | Directly below both panels and their action bar. The panels have a fixed height, so that the ad starts at about 60 to 90% of a screen 800px high |
| Single column | After the input or the short result: whichever keeps input and result together and the ad inside the first screen. If both are impossible, the ad follows directly after the result |
| Small screen | At 60 to 100% of the first screen if that does not separate action and result, else directly after the result |
| Studio | Below the preview |

- More detail of a result may follow below the ad, such as the signature of a JWT or the next runs of a cron expression.
- **The ad does not move when a result grows.** The area above it has a height for all states (empty, error, result) and scrolls inside. Use the layout for that, never a script. It stands outside of `flex-1` and gap wrappers. What the user changes on purpose (more rows, an opened disclosure, a resized editor) may move it.
- **48px to controls** above, below and, from `lg`, at the sides. The component has this distance as padding: no `className`, no wrapper with a margin.
- **Reserved height:** 320px in a block narrower than 32rem, 200px from there on. Label and frame are visible with an ad (`data-ad-status="filled"`) and with the links to related topics that Google may put into a slot without one (`unfill-optimized`): without a label they would look like links of this site. The variant `ad-shown` in `index.css` has this list. With `unfilled` or no status both stay hidden and the space stays empty, so nothing moves.
- **No sideways scrolling of the page.** Google sizes the content when the page loads. If the window gets narrower afterwards, the box around the ad scrolls inside; ad content is never cut off.
- **Label:** "Advertisement" (`ads.label`) above the ad, 12px, `muted`. No other text, no request to support the site.
- **One request per mount**, never while typing or after a change of the state.
- **Only on `tools.yowu.dev`.** On every other host the page has a placeholder of the same size and sends nothing to Google (`src/lib/ads.ts`, inline script in `index.html`).

`src/tools/adPlacement.test.tsx` checks number, order and requests for every tool. Add a new tool there. Heights and distances need a look in the browser.

Sources:

- Google Ad Manager, "Viewability best practices" and "5 factors of viewability": the best place is right above the fold, not at the top. 68% of the ads above the fold are viewable, 40% of those below. Too many ads on the first screen drive visitors away.
- AdSense program policies on ad placement: only "Advertisements" or "Sponsored Links" as a label, nothing that asks for support, no buttons, links, menus or downloads close to an ad, no new ad without a request of the user. `data-ad-status` may be used to hide empty units.
- ui-ux-pro-max has no rules for ads. Applied: "Content Jumping" (reserve the space) and "Touch Spacing" (at least 8px, 48px here).

### Home and shell

**Groups.** `src/tools/categories.ts` puts each tool into one of 5 groups. The home page, the sidebar, the command palette and the static HTML use the same groups in the same order. A group has a name in `toolCategory`, a tool has one short line in `toolSummary` (about 30 Latin or 20 Korean, Japanese or Chinese characters, so that it stays on one line of a card).

**Home page**, from top to bottom:

1. `h1` and one sentence. No hero, no picture. The first screen shows tools at 1280 x 800 and at 375 x 812.
2. Search field with a label. It filters while typing, Enter opens the first result, up and down move between the field and the results, Escape clears. A `role="status"` tells the number of results. Without a result: `EmptyState` and a button that shows all tools.
3. Favourites and recent tools, only if there are any. They show only icon and name, and no tool twice.
4. All tools in groups. A card is a link with icon, name and short line; the name of the link is the name of the tool.
5. Text about the project, at most `max-w-prose` wide.

`src/lib/homeContent.ts` has the content for the page and for the static HTML. Do not add text to only one of them.

**Sidebar**: search button with its shortcut, favourites, recent tools, groups. Only this list scrolls. The head, the language, the settings and the theme stay.

- Recent tools leave out favourites and the open tool.
- The open tool has `surface-selected`, `link`, a bar in `accent` at its left and `aria-current`. If it is out of sight, the list scrolls to it.
- The star is an `IconButton` next to the link, always visible, named with the tool.
- Group names are not headings: the first heading of a page is its `h1`.
- Collapsed (64px): expand, home, search, icon links with a `Tooltip`, settings. The settings dialog has language, theme, order of the tools, stored data and installation, so nothing is missing there. The list has a thin scrollbar and no padding at the sides: on Windows and Linux the scrollbar takes up to 17px, and the icons of 40px have to fit beside it.
- Below `lg` the same content is a modal menu from the left. A top bar has the menu button, the name of the app and a search button.

**Command palette**: the field is a `combobox` that keeps the focus, the results are a `listbox` with groups, and `aria-activedescendant` names the active option. Without a search: favourites, recent tools, then the groups, each tool once. With a search, the group of the best match comes first. An option contains no other control, so the button for favourites is in the footer.

**Search**: `src/lib/toolSearch.ts` for both the home page and the palette. It finds names, page names, short lines, descriptions and keywords, and ignores case, accents and full width letters. Keywords in `src/tools/index.ts` are in all 5 languages.

**Install prompt**: a part of the page, never over it. It stands in the open sidebar on large screens, else on the home page between the tools and the text. Tools do not show it. Only the prompt for a new version is fixed, because it matters on every page.

**Focus**: the skip link is the first stop. After another tool is opened, the focus is on `main` unless it is already inside. Closing a menu, a dialog or the palette returns it to the button that opened it.

### Numbers and dates

`src/lib/format.ts` is the only place that turns numbers, sizes, durations and dates into text. It uses `Intl` with the locale of the page and keeps the formatters. Do not call `toLocaleString` or create a formatter elsewhere.

- This is for what people read. A result that is copied or parsed stays exactly as it is, whatever the language: time stamps, the formats of the time tool, the run dates of cron, JSON, exported files, cURL, hashes and SQL.
- `tabular-nums` where numbers change (progress, counters, time) or stand in columns.
- Values that the user types back, such as time codes of a video, keep their fixed form.

### Long content

- Design each place for no value, a normal one and a very long one: a URL without spaces, a file name of 200 characters, a list of thousands.
- A flex or grid child with text has `min-w-0`, else its longest word sets the width of the page.
- Text that the user reads in full wraps (`break-all` for URLs, paths and hashes). A name in a list may be cut with `truncate`; the full value is in `title`, and choosing the entry shows it in full.

## Mobile and touch

- Controls have `touch-action: manipulation` (the base layer of `src/index.css`), so a second tap does not zoom. An area that is dragged has `touch-none`.
- A list or content that scrolls in a dialog, drawer or menu has `overscroll-contain`: the page behind it does not move.
- The viewport has `viewport-fit=cover`. What stands at an edge of the screen keeps `env(safe-area-inset-*)` free: the app frame, dialogs (`p-safe-4`), drawers, toasts and other `fixed` elements.
- On a touch device (`isTouchDevice` in `src/lib/touch.ts`) no field takes the focus by itself, because the keyboard would cover the page: `Dialog` focuses itself instead. A field that the user asked for, such as a new row or "Rename", may take it.
- No horizontal scrolling of the page at 320px. Tables, code and diffs scroll in their own area.
- A row with a label and a control wraps (`flex flex-wrap`), and a text field in a row can shrink (`flex-1 min-w-0`). `Select` shrinks by itself and cuts its value.
- Order on small screens: input, options, primary action, error, result.
- The first screen of a tool shows its input.
- Use `dvh`, not `vh`, for heights that fill the screen.
- Everything that works by drag (crop, sort, resize) also works by buttons or fields (WCAG 2.2, 2.5.7) and with pointer events.
- `hover:` styles are only decoration.

## Texts

- All texts come from `src/i18n`, in en-US, ko-KR, ja-JP, zh-CN and es-ES.
- Buttons: a verb and at most 3 words. The same action has the same key everywhere, for example `common.copy`.
- Errors: what happened, then what to do. No apology, no error code alone. "The URL has no host. Add one, for example https://example.com."
- No sentences built from parts. Use placeholders such as `{count}` and translate the whole sentence.
- No full stop in labels and buttons, full stop in sentences. No exclamation marks, no emoji, no capital letters for emphasis.
- Format numbers and dates with the locale of the page, not of the browser.
- `…`, one character, never three dots: placeholders and texts for work in progress.
- No filler: "please", "simply", "easily", "por favor", "简单地", "簡単に". The polite form that a language uses anyway stays (`~해 주세요`, `してください`, `请`).
- Code, values of the user and names of brands have `translate="no"`, so that a translation by the browser does not change them. The editor (CodeMirror) has it already.
- Text for users is never written into JSX or code. Lint checks JSX (see below).

| Language | Style |
|---|---|
| English | Sentence case |
| Korean | Buttons as nouns (`복사`), sentences in `~습니다`, requests in `~해 주세요` |
| Japanese | Buttons as nouns, sentences in です・ます |
| Chinese | Short verbs, full width punctuation in sentences |
| Spanish | Buttons in the infinitive (`Copiar`), address with `tú` |

Spanish and English texts are often much longer than Korean, Japanese and Chinese ones. Buttons grow and wrap, they never cut text. Check es-ES for length and ko-KR for line breaks (`break-keep`).

## Automatic checks

`pnpm lint` reports these as errors in `apps/web/src`, without tests, test helpers and locale files. The rules are in `apps/web/eslint-rules/design.js`.

| Rule (`design/...`) | Reports | Where |
|---|---|---|
| `no-palette-class` | Classes of the Tailwind palette, also `white` and `black` | All `.ts` and `.tsx` files |
| `no-hex-color` | Hex colours in strings | All |
| `no-small-text` | Font sizes below 12px in classes, styles and CSS in strings | All |
| `no-static-click` | `onClick` on `div`, `span`, `li` and `tr`, except on a `fixed inset-0` backdrop | All |
| `no-raw-element` | `<button>` and `<select>` | Outside `src/components` |
| `no-fixed-overlay` | `fixed inset-0` | Outside `src/components` |
| `no-literal-text` | Text in JSX and in `aria-label`, `title`, `placeholder` and `alt`. Names of formats, units, code and brands are in one list with reasons in `design.js` | All `.tsx` files but the page of components (`src/components/dev`) |

`no-console` of ESLint also reports `console.log`, `info` and `debug`; `warn` and `error` are for problems that a developer must see.

`apps/web/eslint-rules/exceptions.js` lists every place where a rule does not apply, with the reason and the exact number of findings. Lint fails with more findings and also with fewer, and `src/lib/designRules.test.ts` fails if the list grows. The rules read strings as written: a class built from parts, such as `text-${colour}-500`, passes.

`src/accessibility.test.tsx` runs axe-core on the home page, every tool page as it opens, the large layout and an open dialog, command palette, menu and select: names of controls and fields, roles, ARIA attributes, headings and landmarks. It does not see results of a tool, and jsdom judges no colours or sizes. `src/lib/designTokens.test.ts` checks the contrast of the tokens.

Everything else in the list below is checked by hand.

## Before merging

- [ ] One primary action, all controls in a row have one height
- [ ] Only tokens and shared components, no new variant inside a tool
- [ ] Empty, loading, error and disabled states exist
- [ ] Light and dark mode checked
- [ ] 320px, 768px, 1024px with open sidebar and 1440px checked
- [ ] Whole task done by keyboard, focus always visible
- [ ] Every control has a name, every field a label, errors are announced
- [ ] Touch: nothing depends on hover, sizes as above
- [ ] Texts in all 5 languages, no hard-coded string
- [ ] New colour or pair: table changed and `contrast.mjs` passes
- [ ] This guide changed if a token, component or pattern changed
