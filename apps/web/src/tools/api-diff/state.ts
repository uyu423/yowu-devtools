import type { ToolStateOptions } from '@/hooks/useToolState';
import { removeSecrets } from '@/lib/secrets';
import type { ApiDiffState, KeyValuePair } from './types';

export const createPair = (key = '', value = ''): KeyValuePair => ({
  id: crypto.randomUUID(),
  key,
  value,
});

export const isFilledIn = ({ key, value }: KeyValuePair) =>
  key.trim() !== '' || value.trim() !== '';

export const DEFAULT_STATE: ApiDiffState = {
  method: 'GET',
  path: '/api/v1/example',
  params: [createPair()],
  headers: [createPair()],
  body: '',
  domainA: '',
  domainB: '',
  includeCookies: false,
  activeTabA: 'body',
  activeTabB: 'body',
};

export const TOOL_OPTIONS: ToolStateOptions<ApiDiffState> = {
  shareStateFilter: ({
    method,
    path,
    params,
    headers,
    body,
    domainA,
    domainB,
    includeCookies,
  }) => ({
    method,
    path,
    params: params.filter(isFilledIn),
    headers: headers.filter(isFilledIn),
    body,
    domainA,
    domainB,
    includeCookies,
  }),
  // Versions before 1.19.0 stored both responses, which come back from the storage
  storedStateFilter: ({
    method,
    path,
    params,
    headers,
    body,
    domainA,
    domainB,
    includeCookies,
    activeTabA,
    activeTabB,
  }) => ({
    method,
    path,
    params,
    headers,
    body,
    domainA,
    domainB,
    includeCookies,
    activeTabA,
    activeTabB,
  }),
  removeSecrets: (shared) =>
    removeSecrets((filter) => ({
      ...shared,
      domainA: filter.url(shared.domainA ?? ''),
      domainB: filter.url(shared.domainB ?? ''),
      path: filter.url(shared.path ?? ''),
      params: filter.pairs(shared.params ?? [], 'parameter'),
      headers: filter.pairs(shared.headers ?? [], 'header'),
      body: filter.body(shared.body ?? ''),
    })),
};
