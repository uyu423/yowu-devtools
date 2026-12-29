/**
 * For scrollTo() and scrollIntoView(): 'smooth' in a script wins over
 * `scroll-behavior: auto` in index.css, so the script has to ask as well.
 */
export const getScrollBehavior = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
