/** For example "1:05.25", with hours only if there are any */
export function formatTime(seconds: number): string {
  // Rounded down, so that the printed duration never exceeds the real one.
  // The tiny addend absorbs floating point error (2.3 * 100 = 229.99999999999997).
  const hundredths = Math.floor(seconds * 100 + 1e-6);
  const h = Math.floor(hundredths / 360000);
  const m = Math.floor((hundredths % 360000) / 6000);
  const s = Math.floor((hundredths % 6000) / 100);
  const pad = (value: number) => value.toString().padStart(2, '0');

  const rest = `${pad(s)}.${pad(hundredths % 100)}`;
  return h > 0 ? `${h}:${pad(m)}:${rest}` : `${m}:${rest}`;
}

/** Without the hundredths, for progress: "1:05" */
export const formatSeconds = (seconds: number) =>
  formatTime(seconds).replace(/\.\d+$/, '');

/** Reads "h:mm:ss.xx", "m:ss" or "ss"; NaN when the text is not a time. */
export function parseTime(text: string): number {
  const match = /^(?:(?:(\d*):)?(\d*):)?(\d*(?:\.\d*)?)$/.exec(text.trim());
  if (!match) return NaN;
  const [h, m, s] = match.slice(1).map((part) => Number(part || 0));
  return h * 3600 + m * 60 + s;
}
