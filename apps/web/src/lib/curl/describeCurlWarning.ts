import type { CurlWarning } from './types';

/** Text of a warning in the language of the page */
export const describeCurlWarning = (
  { code, value }: CurlWarning,
  t: (key: string) => string
): string => t(`tool.curl.warning.${code}`).replace('{value}', () => value);
