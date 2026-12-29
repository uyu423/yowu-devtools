import {
  appendQueryParams,
  canHaveBody,
  getImpliedContentType,
  getRowsInUse,
} from './request';
import type { ApiBurstTestState } from './types';

/** For use between double quotes */
const escapeShellArg = (text: string): string =>
  // "!" starts a history expansion in interactive shells and has no escape inside
  // double quotes, so it goes into single quotes
  text.replace(/[\\"$`]/g, '\\$&').replace(/!/g, `"'!'"`);

/** `hey` limits each worker, not all of them together */
const getRatePerWorker = ({
  rateLimit,
  concurrency,
}: ApiBurstTestState): number =>
  rateLimit.type === 'perWorker'
    ? rateLimit.qps
    : // Fractions are allowed. Round down to stay within the limit, but not to 0, which means no limit.
      Math.max(1, Math.floor((rateLimit.qps / concurrency) * 1e6)) / 1e6;

/** Command for the same test with https://github.com/rakyll/hey */
export function toHeyCommand(state: ApiBurstTestState): string {
  const { loadMode, method, body } = state;
  const parts = [
    'hey',
    loadMode.type === 'duration'
      ? `-z ${loadMode.durationMs / 1000}s`
      : `-n ${loadMode.n}`,
    `-c ${state.concurrency}`,
  ];

  if (state.rateLimit.type !== 'none') {
    parts.push(`-q ${getRatePerWorker(state)}`);
  }

  // Whole seconds. The default is 20, and 0 means no timeout.
  const timeoutSeconds = Math.ceil(state.timeoutMs / 1000);
  if (timeoutSeconds !== 20) parts.push(`-t ${timeoutSeconds}`);
  if (state.useHttp2) parts.push('-h2');
  if (method !== 'GET') parts.push(`-m ${method}`);

  const headers = getRowsInUse(state.headers);
  for (const { key, value } of headers) {
    parts.push(`-H "${escapeShellArg(`${key}: ${value}`)}"`);
  }

  if (body.text && canHaveBody(method)) {
    parts.push(`-d "${escapeShellArg(body.text)}"`);
    const impliedType = getImpliedContentType(body.mode);
    const hasContentType = headers.some(
      ({ key }) => key.toLowerCase() === 'content-type'
    );
    if (impliedType && !hasContentType) parts.push(`-T "${impliedType}"`);
  }

  // The address has to be last
  const url = appendQueryParams(state.url, getRowsInUse(state.params));
  parts.push(`"${escapeShellArg(url)}"`);
  return parts.join(' ');
}
