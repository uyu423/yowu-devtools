import type { UrlToolState } from './state';

export function convertUrl({ input, mode, plusForSpace }: UrlToolState): {
  result: string;
  error: string | null;
} {
  if (!input) {
    return { result: '', error: null };
  }
  try {
    if (mode === 'encode') {
      const encoded = encodeURIComponent(input);
      return { result: plusForSpace ? encoded.replace(/%20/g, '+') : encoded, error: null };
    }
    const normalized = plusForSpace ? input.replace(/\+/g, '%20') : input;
    return { result: decodeURIComponent(normalized), error: null };
  } catch (error) {
    return { result: '', error: (error as Error).message };
  }
}
