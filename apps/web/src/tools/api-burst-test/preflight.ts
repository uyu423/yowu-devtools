import { getBodyText, getImpliedContentType, getRowsInUse } from './request';
import type { ApiBurstTestState } from './types';

/** A setting for which the browser asks the server first, with an OPTIONS request */
export interface PreflightTrigger {
  type: 'authorization' | 'custom-header' | 'content-type' | 'method';
  /** Missing when a JSON body implies the content type */
  header?: string;
  /** Method or content type */
  value?: string;
}

// https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS#simple_requests
const SIMPLE_METHODS = new Set(['GET', 'HEAD', 'POST']);
const SIMPLE_HEADERS = new Set([
  'accept',
  'accept-language',
  'content-language',
  'content-type',
]);
const SIMPLE_CONTENT_TYPES = new Set([
  'application/x-www-form-urlencoded',
  'multipart/form-data',
  'text/plain',
]);

const isSimpleContentType = (value: string) =>
  SIMPLE_CONTENT_TYPES.has(value.toLowerCase().split(';')[0].trim());

export function detectPreflightTriggers(
  state: ApiBurstTestState
): PreflightTrigger[] {
  const triggers: PreflightTrigger[] = [];
  let hasContentType = false;

  if (!SIMPLE_METHODS.has(state.method)) {
    triggers.push({ type: 'method', value: state.method });
  }

  for (const { key, value } of getRowsInUse(state.headers)) {
    const name = key.toLowerCase();
    if (name === 'content-type') hasContentType = true;
    if (name === 'authorization') {
      triggers.push({ type: 'authorization', header: key });
    } else if (!SIMPLE_HEADERS.has(name)) {
      triggers.push({ type: 'custom-header', header: key });
    } else if (name === 'content-type' && !isSimpleContentType(value)) {
      triggers.push({ type: 'content-type', header: key, value });
    }
  }

  const impliedType =
    getBodyText(state) !== undefined && !hasContentType
      ? getImpliedContentType(state.body.mode)
      : undefined;
  if (impliedType && !isSimpleContentType(impliedType)) {
    triggers.push({ type: 'content-type', value: impliedType });
  }

  return triggers;
}
