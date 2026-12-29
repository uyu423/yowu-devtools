---
paths:
  - "apps/web/src/**/*.tsx"
  - "apps/web/src/index.css"
---

# UI work in apps/web

- Read `docs/design/DESIGN_SYSTEM.md` before you change UI. Its status table says what the code already has. Do not use a class or component that does not exist yet.
- If the skill `ui-ux-pro-max` is installed, query it for the task and name in your report what you applied. Where it disagrees with the guide, the guide wins.
- Use tokens, not palette classes (`gray-500`, `blue-600`) or hex values, in new and changed code. They are defined in `apps/web/src/index.css`; the "Replaces" column of the token table shows the old class.
- `pnpm lint` rejects palette classes, hex colours, font sizes below 12px, `onClick` on `div`, `span`, `li` and `tr`, and outside `src/components` a raw `<button>`, `<select>` or `fixed inset-0`. Use the token or component that the message names, or extend the shared one. Do not add to `apps/web/eslint-rules/exceptions.js` and do not disable a rule.
- `apps/web/src/accessibility.test.tsx` runs axe on every page. Add the open state of a new kind of overlay or list there.
- Use the shared component if there is one in `src/components`. Do not write another button, field, select, dialog, tab, empty state or error box. Extend the shared one if it lacks something.
- One primary action per page. Mark selected options with the selected style, never with the primary fill.
- Give every control its hover, focus, disabled and, if it waits, loading state. Give every result area its empty and error state.
- Check light and dark mode, a width of 320px without horizontal scrolling of the page, and the whole task by keyboard only.
- Every input has a label, every icon button an `aria-label`. Nothing is reachable by hover only. No text below 12px.
- Texts come from `src/i18n`, in all 5 languages. Check the longest one in the layout.
- Numbers and dates for people come from `src/lib/format.ts`. Values that are copied or parsed stay as they are.
- Fields for code, tokens and URLs use `isCode`; add `trimsPaste` where surrounding spaces can never be meant. No `inputMode="numeric"` where a minus sign is possible: the keypad of the iPhone has none.
- Names of code and brands get `translate="no"`.
- If you change a token, a shared component or a pattern, change the guide in the same commit. After a change of a colour run `node docs/design/contrast.mjs`.
