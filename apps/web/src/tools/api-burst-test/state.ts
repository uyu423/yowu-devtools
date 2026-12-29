import type { ToolStateOptions } from '@/hooks/useToolState';
import type { KeyValueItem } from '@/lib/http/editableRequest';
import { removeSecrets } from '@/lib/secrets';
import { getRowsInUse } from './request';
import type { ApiBurstTestState } from './types';

export const DEFAULT_STATE: ApiBurstTestState = {
  url: '',
  method: 'GET',
  params: [],
  headers: [],
  body: { mode: 'raw', text: '' },
  includeCookies: false,
  concurrency: 5,
  useHttp2: false,
  loadMode: { type: 'requests', n: 100, durationMs: 10000 },
  rateLimit: { type: 'none', qps: 100 },
  timeoutMs: 10000,
  bodyHandling: 'cancel',
};

// The position gives the same ID on every render until an edit stores it
const withId = (row: KeyValueItem, index: number): KeyValueItem =>
  row.id ? row : { ...row, id: `shared-${index}` };

/** Give all rows an ID: share links leave them out */
export const withRowIds = (state: ApiBurstTestState): ApiBurstTestState => ({
  ...state,
  params: state.params.map(withId),
  headers: state.headers.map(withId),
});

const toSharedRows = (rows: KeyValueItem[]) =>
  getRowsInUse(rows).map(({ key, value, enabled }) => ({
    key,
    value,
    enabled,
  }));

export const TOOL_OPTIONS: ToolStateOptions<ApiBurstTestState> = {
  // Headers are left out: here they mostly hold credentials
  shareStateFilter: ({
    url,
    method,
    params,
    body,
    concurrency,
    loadMode,
    rateLimit,
    timeoutMs,
    useHttp2,
    bodyHandling,
  }) => ({
    url,
    method,
    concurrency,
    loadMode,
    rateLimit,
    timeoutMs,
    useHttp2,
    bodyHandling,
    ...(params.length > 0 && {
      params: toSharedRows(params) as ApiBurstTestState['params'],
    }),
    ...(body.text.trim() && { body }),
  }),
  // Versions before 1.19.0 knew more fields, among them a password
  storedStateFilter: ({
    url,
    method,
    params,
    headers,
    body,
    includeCookies,
    concurrency,
    useHttp2,
    loadMode,
    rateLimit,
    timeoutMs,
    bodyHandling,
  }) => ({
    url,
    method,
    params,
    headers,
    body,
    includeCookies,
    concurrency,
    useHttp2,
    loadMode,
    rateLimit,
    timeoutMs,
    bodyHandling,
  }),
  removeSecrets: (shared) =>
    removeSecrets((filter) => ({
      ...shared,
      url: filter.url(shared.url ?? ''),
      params: shared.params && filter.pairs(shared.params, 'parameter'),
      body: shared.body && {
        ...shared.body,
        text: filter.body(shared.body.text),
      },
    })),
};
