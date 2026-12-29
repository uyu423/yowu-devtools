import type { ToolStateOptions } from '@/hooks/useToolState';
import { createKeyValueItem } from '@/lib/http/editableRequest';
import { removeSecrets, type SecretFilter } from '@/lib/secrets';
import type { ApiTesterState, KeyValueItem, RequestBody } from './types';
import { moveQueryToParams } from './utils';

export const DEFAULT_STATE: ApiTesterState = {
  method: 'GET',
  url: '',
  queryParams: [createKeyValueItem()],
  headers: [createKeyValueItem('Content-Type', 'application/json')],
  body: { kind: 'none' },
  timeoutMs: 30000,
  followRedirects: true,
  credentials: 'omit',
  includeCookies: false,
  selectedMode: 'direct',
  activeTab: 'params',
  responseTab: 'body',
};

// The position gives the same ID on every render until an edit stores it
const withId = <T extends { id: string }>(item: T, index: number): T =>
  item.id ? item : { ...item, id: `shared-${index}` };

const withBodyIds = (body: RequestBody): RequestBody => {
  switch (body.kind) {
    case 'urlencoded':
      return { ...body, items: body.items.map(withId) };
    case 'multipart':
      return {
        ...body,
        // Older share links have no type; they only ever contained text
        items: body.items.map((item, index) => ({
          ...withId(item, index),
          type: item.type ?? 'text',
        })),
      };
    default:
      return body;
  }
};

/**
 * Give all rows an ID (share links leave them out). Without them, editing one
 * row would change all rows.
 */
export const withRowIds = (state: ApiTesterState): ApiTesterState => ({
  ...state,
  queryParams: state.queryParams.map(withId),
  headers: state.headers.map(withId),
  body: withBodyIds(state.body),
});

/** Rows in use, without their IDs */
const toSharedRows = (rows: KeyValueItem[]) =>
  rows
    .filter((row) => row.enabled && row.key)
    .map(({ key, value, enabled }) => ({ key, value, enabled }));

/** Undefined if nothing of the body can be shared */
const toSharedBody = (body: RequestBody) => {
  switch (body.kind) {
    case 'none':
      return undefined;
    case 'urlencoded': {
      const items = toSharedRows(body.items);
      return items.length > 0 ? { kind: body.kind, items } : undefined;
    }
    case 'multipart': {
      // Files are too large for a URL
      const items = body.items
        .filter((item) => item.type === 'text' && item.key)
        .map(({ key, type, textValue }) => ({ key, type, textValue }));
      return items.length > 0 ? { kind: body.kind, items } : undefined;
    }
    default:
      return body;
  }
};

/** Only what is needed to repeat the request */
const toShared = (state: ApiTesterState): Partial<ApiTesterState> => {
  const { method, url, queryParams, headers, body, includeCookies } =
    moveQueryToParams(state);
  const sharedParams = toSharedRows(queryParams);
  const sharedHeaders = toSharedRows(headers);
  // Leave out the default Content-Type. A text body needs it, because it
  // would be sent as text/plain next to other shared headers.
  const otherHeaders = sharedHeaders.filter(
    ({ key, value }) =>
      body.kind === 'text' ||
      !(key === 'Content-Type' && value === 'application/json')
  );
  const sharedBody = toSharedBody(body);

  // The receiver adds the IDs of the rows
  return {
    method,
    url,
    includeCookies,
    ...(sharedParams.length > 0 && { queryParams: sharedParams }),
    // An empty list keeps the receiver from adding the default header
    ...((otherHeaders.length > 0 || sharedHeaders.length === 0) && {
      headers: otherHeaders,
    }),
    ...(sharedBody && { body: sharedBody }),
  } as Partial<ApiTesterState>;
};

const removeBodySecrets = (
  body: RequestBody,
  filter: SecretFilter
): RequestBody => {
  switch (body.kind) {
    case 'text':
    case 'json':
      return { ...body, text: filter.body(body.text) };
    case 'urlencoded':
      return { ...body, items: filter.pairs(body.items, 'body') };
    case 'multipart':
      return {
        ...body,
        items: body.items.map((item) => ({
          ...item,
          textValue: filter.pair(item.key, item.textValue ?? '', 'body'),
        })),
      };
    default:
      return body;
  }
};

/**
 * The body as the browser keeps it. Files soon fill its storage, and nothing else could
 * be saved then. Their rows stay and ask for a file again.
 */
export const withoutFiles = (body: RequestBody): RequestBody =>
  body.kind === 'multipart'
    ? {
        ...body,
        items: body.items.map((item) =>
          item.type === 'file'
            ? { id: item.id, key: item.key, type: item.type }
            : item
        ),
      }
    : body;

export const TOOL_OPTIONS: ToolStateOptions<ApiTesterState> = {
  shareStateFilter: toShared,
  storedStateFilter: (state) => ({ ...state, body: withoutFiles(state.body) }),
  removeSecrets: (shared) =>
    removeSecrets((filter) => ({
      ...shared,
      url: filter.url(shared.url ?? ''),
      queryParams:
        shared.queryParams && filter.pairs(shared.queryParams, 'parameter'),
      headers: shared.headers && filter.pairs(shared.headers, 'header'),
      body: shared.body && removeBodySecrets(shared.body, filter),
    })),
};
