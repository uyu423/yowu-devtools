/** What API Burst Test and API Diff get when the user sends them the request */

import type { ApiTesterState, KeyValueItem, RequestBody } from './types';
import {
  headersForBody,
  headersWithContentType,
  moveQueryToParams,
} from './utils';

const BURST_TEST_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'OPTIONS'];

const inUse = (rows: KeyValueItem[]) =>
  rows.filter((row) => row.enabled && row.key);

/** The body as text. Multipart has none that the other tools could send. */
const toBodyText = (body: RequestBody): string => {
  switch (body.kind) {
    case 'text':
    case 'json':
      return body.text || '';
    case 'urlencoded':
      return inUse(body.items)
        .map(
          ({ key, value }) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
        )
        .join('&');
    default:
      return '';
  }
};

/** API Burst Test keeps its defaults for the load */
export const toBurstTestState = (state: ApiTesterState) => {
  // The receiver appends the parameters to the URL
  const { url, queryParams } = moveQueryToParams(state);
  const { method, headers, body, includeCookies } = state;
  const toRows = (rows: KeyValueItem[]) =>
    inUse(rows).map(({ key, value }) => ({
      id: crypto.randomUUID(),
      key,
      value,
      enabled: true,
    }));
  const modes: Partial<Record<RequestBody['kind'], string>> = {
    json: 'json',
    urlencoded: 'form',
  };

  return {
    tool: 'api-burst-test',
    url,
    method: BURST_TEST_METHODS.includes(method) ? method : 'GET',
    params: toRows(queryParams),
    headers: toRows(headersForBody(headers, body)),
    body: { mode: modes[body.kind] ?? 'raw', text: toBodyText(body) },
    includeCookies,
  };
};

const splitUrl = (url: string): { domain: string; path: string } => {
  try {
    const { origin, pathname } = new URL(url);
    return { domain: origin, path: pathname };
  } catch {
    return { domain: '', path: url };
  }
};

export const toApiDiffState = (state: ApiTesterState, side: 'A' | 'B') => {
  const { url, queryParams } = moveQueryToParams(state);
  const { method, headers, includeCookies } = state;
  const { domain, path } = splitUrl(url);
  const body = toBodyText(state.body);
  /** API Diff has one empty row where there are none */
  const toRows = (rows: KeyValueItem[]) => {
    const used = inUse(rows);
    return (used.length > 0 ? used : [{ key: '', value: '' }]).map(
      ({ key, value }) => ({ id: crypto.randomUUID(), key, value })
    );
  };

  return {
    tool: 'api-diff',
    method,
    path,
    params: toRows(queryParams),
    // API Diff takes a body without a type for JSON
    headers: toRows(
      (body ? headersWithContentType : headersForBody)(headers, state.body)
    ),
    body,
    domainA: side === 'A' ? domain : '',
    domainB: side === 'B' ? domain : '',
    includeCookies,
  };
};
