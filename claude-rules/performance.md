---
paths:
  - "apps/web/src/**/*.{ts,tsx}"
  - "apps/web/*.ts"
---

# Performance and storage in apps/web

Adapted from vercel-labs/agent-skills at 18e8440 (MIT). "First Load" and "Performance & Workers" in AGENTS.md come first; this file adds to them.

Measure before you optimise: React Profiler, `pnpm build` for sizes, an input of several MB. Skip micro-optimisations (combined loops, cached property reads, `Set` for 10 entries).

## Loading

- Load a large library only in the tool or action that needs it: `import()` with a literal path, or a worker. ffmpeg loads when a video is processed.
- Preload on intent with `preloadOnIntent`, not on mount.
- Import from the file that has the function, not from an `index.ts` that also pulls in components. Named imports from `lucide-react` are fine.
- Before adding a dependency, check the platform (`Intl`, `URL`, `crypto.subtle`, `structuredClone`) and what `package.json` already has. Remove a dependency with its last import.
- Start independent requests together with `Promise.all`. Check cheap conditions before an `await`.

## Input and large data

- Typing stays immediate. Delay expensive results with `useDebouncedValue`, or `useDeferredValue` if only rendering is slow.
- Parse, format, compare and hash large input in a worker with `useWebWorker`. Create the worker factory outside the component.
- Run anything whose duration the user controls, such as their regular expression, in a worker that can be terminated after a timeout.
- Show long lists and texts with `useRowScroller` or `LargeTextView`. `content-visibility` only for a few hundred static rows.
- Do not search a list inside a loop or inside every node: build a `Map` or `Set` once.
- `Math.max(...items)` fails for large arrays: use a loop.
- Regular expressions with the flag `g` or `y` keep `lastIndex`: do not share them between calls of `test` or `exec`.

## Listeners and dragging

- Register global listeners only while they are needed: `mousedown` while a menu is open, `beforeunload` while work is running.
- Keyboard shortcuts use `useGlobalKeyDown`. Leave copying alone if the user has selected text.
- Drag with pointer events and `setPointerCapture`, so that touch works. Give the handle a keyboard alternative.
- While dragging, change a local value or a style only. Write the tool state and the storage once, at the end.
- `passive: true` for scroll, wheel and touch listeners that do not call `preventDefault`. If they do, register them with `{ passive: false }`; `onTouchStart` in React cannot prevent scrolling.

## Storage

Keys: section 10 of AGENTS.md.

- Every access can throw: storage may be blocked, full or hold broken data. Write with `storeItem` from `src/lib/safeStorage.ts`. Read in `try`, also at module level and in `useState` initialisers, and check the shape of what you read.
- A failed write must not break the tool. Never write unprotected in an effect: the error would unmount the page.
- Existing data of users stays readable. When the shape changes, convert the old one and test this with a stored example. Do not overwrite data with an unknown version.
- Store settings and small input only. Exclude files, responses, results and large text with `storedStateFilter`. Do not store new secrets.
- Do not serialise the whole state on every keystroke: debounce the write and flush it when the page is hidden.
