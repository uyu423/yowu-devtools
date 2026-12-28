type PopStateHandler = (event: PopStateEvent) => void;

let guard: PopStateHandler | null = null;

// Browsers call popstate listeners in the order they were added, even with `capture`.
// This one is added while the app's modules load, so it runs before the listener of the
// router, which would otherwise already have replaced the page.
window.addEventListener('popstate', (event) => guard?.(event));

/** Sees Back and Forward before the router does; null removes the handler. */
export function setPopStateGuard(handler: PopStateHandler | null): void {
  guard = handler;
}
