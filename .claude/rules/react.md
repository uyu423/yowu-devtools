---
paths:
  - "apps/web/src/**/*.tsx"
  - "apps/web/src/**/use*.ts"
---

# React code in apps/web

Adapted from vercel-labs/agent-skills at 18e8440 (MIT) and the React documentation. AGENTS.md and `docs/design/DESIGN_SYSTEM.md` win over this file. The app is client-only: ignore advice about servers, RSC, hydration, Next.js and SWR.

## State

- Store the smallest state. Calculate everything else while rendering: no `useState` plus `useEffect` that copies or corrects a value.
- Keep an asynchronous result together with its input and show it only while both match, as `hash/useDigest.ts` does with `finished.request === request`. A result of an older input must never appear as current.
- Reset a component with `key={id}`, not with an effect that clears its state.
- Use the functional update if the next state depends on the previous one, always after an `await`. The updater only calculates: no storage, no other setter, no analytics in it.
- One user action makes one `updateState` call.
- Tool state lives in `src/lib/toolStateStore.ts`, outside of React. Only an action of the user calls `updateState`; opening content never writes.
- Updates of an external store are always synchronous, so `startTransition` has no effect on them. Use `useDeferredValue` for the expensive result.
- Pass a function to `useState` if the initial value is expensive or reads storage.
- Keep values that no render shows (timers, drag start, last request) in a ref. Do not read or write refs while rendering.
- Copy before sorting: `toSorted()` or `[...items].sort()`, never `sort()` on props or state.

## Tool folders

- `<Name>Tool.tsx` only puts the page together: state, hooks and the parts from `components/`.
- A calculation moves to a file without React and gets its own test. Its errors are codes, translated where they are shown.
- State that only one part needs stays in that part. Split a shared component by responsibility, not by line count.

## Effects

- An effect synchronises with something outside React: a listener, timer, worker, observer, `document`, object URL. If you cannot name it, do not write the effect.
- Work caused by an action belongs in the handler of the action: saving, requests, opening a dialog, toasts, analytics.
- Never save on mount. An effect that writes back what it has just read deletes data it could not parse and overwrites a second tab.
- Read an external store with `useSyncExternalStore`, as `TabVisibilityWarning` does. This includes `matchMedia` and values shared through storage: for those use `useStoredValue` or `safeLocalStorage.subscribe`.
- Every effect cleans up: listeners, timers, workers, `URL.revokeObjectURL`, requests (`useAbortOnLeave`).
- List all dependencies. Read the latest `t`, callback or state inside a listener with `useEffectEvent`, as `useDialog` does, instead of disabling the lint rule. Call the event function only from effects and do not pass it on.
- Depend on primitive values (`file?.name`, `isOpen`), not on objects created in each render. One effect has one purpose.

## Components

- Define components at module level, never inside another component: each render would remount them and lose focus and input.
- Mount dialogs and palettes only while they are open (`OpenCommandPalette`), instead of guarding every hook with `isOpen`.
- If a boolean prop switches the structure or behaviour, make two components or pass `children`. Booleans for a state (`disabled`, `isLoading`) are fine.
- Prefer `children` to `renderX` props, unless the parent has to pass data.
- Compound components and a context only for shared components with at least 2 different users. Tool panels take a few props.
- Do not pass `t` as a prop: call `useI18n()`.
- `count > 0 && <X />`, never `count && <X />`: 0 would be shown.
- Use a stable id as `key` for lists that can be edited, sorted or filtered. The index is fine for lists that are only displayed.
- React 19: `ref` is a normal prop, no `forwardRef`. No new `React.FC` and no `import React` only for types; do not change old files just for this.

## Memoisation

- `useMemo`, `useCallback` and `memo` need a reason: expensive work, a dependency of an effect, or a prop of a `memo` component. A wrapper around one setter for a normal child has no effect.
- One unstable dependency makes the chain useless. Check the options objects passed to hooks such as `useToolState`.
- Code must stay correct without memoisation. Name exceptions in the comment of the hook, as `useRowScroller` does with `createSource`.
- Do not assert away `undefined` in a closure (`rows!.starts`). The React Compiler may read the property while rendering and crash; this happened in `JsonTreeView`. Return early inside the function.

## Shared code

- Look in `src/hooks`, `src/lib` and `src/components` first: `useGlobalKeyDown`, `useIsDesktop`, `useResolvedTheme`, `useDebouncedValue`, `useAbortOnLeave`, `useShareModal`, `CopyButton`, `FileDownload`.
- A tool never imports from another tool. Move the shared part to one of these folders.
- Compare error codes, not the text of messages. Texts are translated where they are shown.
