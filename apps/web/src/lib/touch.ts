/** Whether the main input is a finger: a focused field opens the keyboard there */
export const isTouchDevice = () =>
  window.matchMedia('(pointer: coarse)').matches;
