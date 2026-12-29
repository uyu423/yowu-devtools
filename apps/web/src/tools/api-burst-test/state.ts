import type { ToolStateOptions } from '@/hooks/useToolState';
import { removeSecrets } from '@/lib/secrets';
import type { ApiBurstTestState } from './types';

/** Without the ids: a link does not need them */
const toSharedRows = (rows: ApiBurstTestState['params']) =>
  rows
    .filter((row) => row.enabled && row.key)
    .map(({ key, value, enabled }) => ({ key, value, enabled }));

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
