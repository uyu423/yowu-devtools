/** Size as UTF-8 */
function getByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

/** Words are what stands between white space */
function getWordCount(str: string): number {
  const trimmed = str.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function getLineCount(str: string): number {
  if (!str) return 0;
  return str.split(/\r\n|\r|\n/).length;
}

/**
 * Characters as they are seen: an emoji or a letter with its marks is one.
 * Only runs with non-ASCII text, plus the character before them that a mark
 * may attach to, need the slower segmentation.
 */
function getCharCount(str: string): number {
  const segmenter = Intl.Segmenter && new Intl.Segmenter();
  let count = str.length;
  for (const [run] of str.matchAll(/[^\r\n]?[^\0-\x7f]+/g)) {
    const characters = segmenter ? segmenter.segment(run) : run;
    count -= run.length;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const _ of characters) count++;
  }
  return count;
}

/** The statistics in the order they are shown, by their key below `tool.stringLength.` */
export function countText(text: string) {
  return [
    ['characters', getCharCount(text)],
    ['charactersNoSpaces', getCharCount(text.replace(/\s/g, ''))],
    ['words', getWordCount(text)],
    ['lines', getLineCount(text)],
    ['bytes', getByteLength(text)],
  ] as const;
}

/** Only HTTP and HTTPS addresses can be loaded */
export function validateUrl(url: string): {
  isValid: boolean;
  error?: 'urlEmpty' | 'urlProtocolInvalid' | 'urlInvalid';
} {
  if (!url.trim()) {
    return { isValid: false, error: 'urlEmpty' };
  }

  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { isValid: false, error: 'urlProtocolInvalid' };
    }
    return { isValid: true };
  } catch {
    return { isValid: false, error: 'urlInvalid' };
  }
}
