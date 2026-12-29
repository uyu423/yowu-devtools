type PopStateHandler = (event: PopStateEvent) => void;

let guard: PopStateHandler | null = null;

// Some browsers call the listeners of popstate in the order they were added, even with
// `capture`. App.tsx loads this file before the router starts, so that this listener
// runs first. The router would otherwise already have replaced the page.
window.addEventListener('popstate', (event) => guard?.(event));

/** Sees Back and Forward before the router does; null removes the handler. */
export function setPopStateGuard(handler: PopStateHandler | null): void {
  guard = handler;
}
