/** Apple keyboards have ⌘ where others have Ctrl. A function, so that tests can change the platform. */
export const isMac = () =>
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);

/** Name of the shortcut that starts the main action of a tool */
export const getRunShortcut = () => (isMac() ? '⌘↵' : 'Ctrl+Enter');
