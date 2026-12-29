import type { ApiDiffState, KeyValuePair } from '../types';

/** URL from domain, path and parameters */
export const buildUrl = (
  domain: string,
  path: string,
  params: KeyValuePair[]
): string => {
  const cleanDomain = domain.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  const queryParams = params
    .filter((p) => p.key.trim())
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');

  const url = `${cleanDomain}${cleanPath}`;
  return queryParams ? `${url}?${queryParams}` : url;
};

/** Quote a value as one POSIX shell argument */
const shellQuote = (value: string): string =>
  `'${value.replace(/'/g, "'\\''")}'`;

/** The request to one of the domains as a cURL command */
export const generateCurl = (
  domain: string,
  {
    method,
    path,
    params,
    headers,
    body,
  }: Pick<ApiDiffState, 'method' | 'path' | 'params' | 'headers' | 'body'>
): string => {
  const parts = ['curl'];
  if (method !== 'GET') parts.push(`-X ${method}`);
  parts.push(shellQuote(buildUrl(domain, path, params)));

  const usedHeaders = headers.filter((h) => h.key.trim());
  for (const { key, value } of usedHeaders) {
    parts.push(`-H ${shellQuote(`${key}: ${value}`)}`);
  }

  if (body && method !== 'GET') {
    if (!usedHeaders.some((h) => h.key.toLowerCase() === 'content-type')) {
      parts.push("-H 'Content-Type: application/json'");
    }
    parts.push(`-d ${shellQuote(body)}`);
  }

  return parts.join(' \\\n  ');
};
