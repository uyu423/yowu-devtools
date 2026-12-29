# UI audit of apps/web

The audit of v1.12.1 (#59) listed what differed from [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Its findings were corrected in #60 (v1.14.0), #61 (v1.15.0), #62 (v1.16.0) and #63 (v1.17.0 to v1.20.0); the git history has the lists. What remains is below. Delete this file, and the links to it, when #64 is done.

## Not checked in a browser

The changes of #60 to #63 were checked by component tests in jsdom. These points need a real browser or a screen reader:

- Screenshots in both themes at 320px, 768px, 1024px with open sidebar and 1440px.
- Dragging by touch: the crop area of both studios, the columns and the height of the panels.
- Targets below 24px and the space around them (WCAG 2.5.8).
- What a screen reader says in dialogs, tabs, the command palette and while a video is processed.

## #64 Automatic checks

| P | Check |
|---|---|
| P1 | `contrast.mjs` in CI |
| P1 | No palette classes, hex values or font sizes below 12px in `.tsx` files |
| P1 | No raw `<button>`, `<select>` or `fixed inset-0` outside `src/components`, with a list of exceptions that only gets shorter |
| P2 | Names of controls and fields, roles and dialogs, in component tests |
| P2 | `onClick` on `div`, `span`, `li` and `tr`, except on backdrops |
| P2 | Screenshots at 320px and 1440px in both themes, no horizontal scrolling |
| P3 | Hard-coded texts in JSX |

Exceptions today: white and black on top of a picture in `CropOverlay`, `bg-black/50` of backdrops, and the raw buttons of `PresetSelector` and `MatchPanel` in regex, which are rows with several lines of text.

Development packages are allowed for these checks if they are maintained and needed. Prefer a small ESLint rule of our own where it is enough, for example for palette classes, raw elements and `onClick` on a `div`.
