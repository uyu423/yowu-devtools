import { screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildShareHash, decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { apiBurstTestTool } from './api-burst-test';
import { apiDiffTool } from './api-diff';
import { apiTesterTool } from './api-tester';
import { curlParserTool } from './curl-parser';

const SECRET = 'TEST-TOKEN-123';
const row = (key: string, value: string) => ({ id: key, key, value, enabled: true });
const pair = (key: string, value = '') => ({ key, value, enabled: true });

/** Each tool that shares requests, with every kind of secret that it can have */
const TOOLS = {
  'api-tester': {
    Component: apiTesterTool.Component,
    state: {
      method: 'POST',
      url: `https://me:${SECRET}@a.dev/x`,
      queryParams: [row('page', '2'), row('access_token', SECRET)],
      headers: [row('Author', 'Mina'), row('Authorization', `Bearer ${SECRET}`), row('Cookie', `sid=${SECRET}`)],
      body: { kind: 'json', text: `{"name":"Mina","password":"${SECRET}"}` },
    },
    found: [
      'URL (user name and password)',
      'access_token (parameter)',
      'Authorization (header)',
      'Cookie (header)',
      'password (body)',
    ],
    safe: {
      method: 'POST',
      url: 'https://a.dev/x',
      queryParams: [pair('page', '2'), pair('access_token')],
      headers: [pair('Author', 'Mina'), pair('Authorization'), pair('Cookie')],
      body: { kind: 'json', text: '{"name":"Mina","password":""}' },
      includeCookies: false,
    },
  },
  'api-diff': {
    Component: apiDiffTool.Component,
    state: {
      domainA: `https://me:${SECRET}@a.dev`,
      domainB: 'https://b.dev',
      path: `/x?token=${SECRET}`,
      params: [row('api_key', SECRET)],
      headers: [row('X-Api-Key', SECRET), row('Author', 'Mina')],
      body: `{"client_secret":"${SECRET}"}`,
    },
    found: [
      'URL (user name and password)',
      'token (parameter)',
      'api_key (parameter)',
      'X-Api-Key (header)',
      'client_secret (body)',
    ],
    safe: {
      domainA: 'https://a.dev',
      domainB: 'https://b.dev',
      path: '/x?token=',
      params: [{ key: 'api_key', value: '' }],
      headers: [
        { key: 'X-Api-Key', value: '' },
        { key: 'Author', value: 'Mina' },
      ],
      body: '{"client_secret":""}',
    },
  },
  'api-burst-test': {
    Component: apiBurstTestTool.Component,
    state: {
      url: `https://a.dev/x?token=${SECRET}`,
      params: [row('sig', SECRET)],
      headers: [row('Authorization', SECRET)],
      sharePrivacy: { includeHeaders: true, includeAuth: false },
      body: { mode: 'form', text: `a=1&password=${SECRET}` },
    },
    found: [
      'token (parameter)',
      'sig (parameter)',
      'Authorization (header)',
      'password (body)',
    ],
    safe: {
      url: 'https://a.dev/x?token=',
      params: [pair('sig')],
      headers: [pair('Authorization')],
      body: { mode: 'form', text: 'a=1&password=' },
    },
  },
  'curl-parser': {
    Component: curlParserTool.Component,
    state: {
      input: `curl https://a.dev/ -u me:${SECRET} -b sid=${SECRET} -H 'X-Token: ${SECRET}' -H 'Author: Mina'`,
    },
    found: ['-u (user name and password)', '-b (cookies)', 'X-Token (header)'],
    safe: {
      input: `curl https://a.dev/ -u ':' -b 'sid=' -H 'X-Token: ' -H 'Author: Mina'`,
    },
  },
};
type ToolId = keyof typeof TOOLS;
const IDS = Object.keys(TOOLS) as ToolId[];

const share = vi.fn();
const stored = (id: ToolId) => localStorage.getItem(buildToolStateKey(id));
const decodeLink = (id: ToolId, link: string) =>
  decodeSharePayload<object>(
    new URLSearchParams(new URL(link).hash.slice(1)).get('d')!,
    id
  )!;

function open(id: ToolId, state: object = TOOLS[id].state) {
  localStorage.setItem(
    buildToolStateKey(id),
    JSON.stringify({ state, updatedAt: 0 })
  );
  const { Component } = TOOLS[id];
  return renderApp(<Component />, `/${id}/`);
}
async function openDialog(id: ToolId, state?: object) {
  const { user } = open(id, state);
  await user.click(screen.getByRole('button', { name: 'Share State' }));
  return { user, dialog: screen.getByRole('dialog') };
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockReturnValue(1);
  share.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'share');
});

describe.each(IDS)('sharing a request with secrets from %s', (id) => {
  it('names the secrets without their values', async () => {
    const { dialog } = await openDialog(id);
    const notice = within(dialog).getByText('Secrets found').parentElement!;
    expect(
      within(notice).getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual(TOOLS[id].found);
    expect(dialog.outerHTML).not.toContain(SECRET);
  });

  it('leaves the values out of the copied link by default', async () => {
    const { user } = await openDialog(id);
    const before = stored(id);
    await user.click(screen.getByRole('button', { name: 'Copy without secrets' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Share link copied.'));
    const shared = decodeLink(id, await navigator.clipboard.readText());
    expect(JSON.stringify(shared)).not.toContain(SECRET);
    expect(shared).toMatchObject(TOOLS[id].safe);
    // The sender keeps everything
    expect(stored(id)).toBe(before);
    expect(before).toContain(SECRET);
  });

  it('puts them into the link when the user decides so', async () => {
    const { user } = await openDialog(id);
    await user.click(screen.getByRole('button', { name: 'Copy with secrets' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Share link copied.'));
    const shared = JSON.stringify(decodeLink(id, await navigator.clipboard.readText()));
    expect(shared.split(SECRET)).toHaveLength(
      JSON.stringify(TOOLS[id].state).split(SECRET).length
    );
  });

  it.each([
    ['Share without secrets', false],
    ['Share with secrets', true],
  ])('offers the same choice in the share sheet: %s', async (name, hasSecrets) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone');
    const { user } = await openDialog(id);
    await user.click(screen.getByRole('button', { name }));
    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    const { text } = share.mock.calls[0][0] as { text: string };
    const shared = decodeLink(id, text.split('\n').at(-1)!);
    expect(JSON.stringify(shared).includes(SECRET)).toBe(hasSecrets);
  });

  it('opens a link that contains secrets as before', () => {
    const { Component, state } = TOOLS[id];
    const hash = buildShareHash({ v: 1, tool: id, state });
    renderApp(<Component />, `/${id}/${hash}`);
    const shown = [
      document.body.textContent,
      ...[...document.querySelectorAll('input, textarea')].map(
        (field) => (field as HTMLInputElement).value
      ),
    ].join('\n');
    expect(shown).toContain(SECRET);
  });
});

it('keeps the dialog as it was for harmless requests', async () => {
  const { user, dialog } = await openDialog('api-tester', {
    url: 'https://a.dev/?author=me',
    headers: [row('Author', 'Mina')],
  });
  expect(within(dialog).queryByText('Secrets found')).toBeNull();
  expect(dialog.getAttribute('aria-describedby')).toBeNull();
  expect(
    within(dialog).getAllByRole('button').map((button) => button.textContent)
  ).toEqual(['', 'Cancel', 'Copy Link']);
  await user.click(screen.getByRole('button', { name: 'Copy Link' }));
  const shared = decodeLink('api-tester', await navigator.clipboard.readText());
  expect(shared).toMatchObject({ headers: [pair('Author', 'Mina')] });
});

it.each([
  [
    'form fields',
    { kind: 'urlencoded', items: [row('password', SECRET), row('a', '1')] },
    { kind: 'urlencoded', items: [pair('password'), pair('a', '1')] },
  ],
  [
    'multipart fields',
    {
      kind: 'multipart',
      items: [
        { id: '1', key: 'token', type: 'text', textValue: SECRET },
        { id: '2', key: 'empty', type: 'text' },
      ],
    },
    {
      kind: 'multipart',
      items: [
        { key: 'token', type: 'text', textValue: '' },
        { key: 'empty', type: 'text', textValue: '' },
      ],
    },
  ],
])('empties secret %s of API Tester', async (_, body, expected) => {
  const { user } = await openDialog('api-tester', { method: 'POST', url: 'https://a.dev/', body });
  await user.click(screen.getByRole('button', { name: 'Copy without secrets' }));
  const shared = decodeLink('api-tester', await navigator.clipboard.readText());
  expect(shared).toMatchObject({ body: expected });
});

it('finds a well-known token under a harmless name', async () => {
  // In two parts, so that scanners for leaked secrets do not report this file
  const key = `AIza${'SyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q'}`;
  const { user, dialog } = await openDialog('api-tester', {
    url: `https://a.dev/${key}`,
    queryParams: [row('key', key)],
  });
  expect(within(dialog).getByText('key').parentElement!.textContent).toBe('key (parameter)');
  expect(within(dialog).getByText('token').parentElement!.textContent).toBe('token (URL path)');
  expect(dialog.outerHTML).not.toContain(key);
  await user.click(screen.getByRole('button', { name: 'Copy without secrets' }));
  const shared = decodeLink('api-tester', await navigator.clipboard.readText());
  expect(JSON.stringify(shared)).not.toContain(key);
  expect(shared).toMatchObject({ url: 'https://a.dev/', queryParams: [pair('key')] });
});

it('still shares without secrets when only they make the link too long', async () => {
  // Pseudo-random text, so that compression cannot shorten it much
  let seed = 1;
  const long = Array.from({ length: 9000 }, () => {
    seed = (seed * 48271) % 2147483647;
    return String.fromCharCode(48 + (seed % 75));
  }).join('');
  const { user, dialog } = await openDialog('api-tester', {
    url: 'https://a.dev/',
    headers: [row('X-Token', long)],
  });
  expect(within(dialog).getByText('With secrets, the link would be too long.')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Copy with secrets' })
  ).toHaveProperty('disabled', true);
  await user.click(screen.getByRole('button', { name: 'Copy without secrets' }));
  const shared = decodeLink('api-tester', await navigator.clipboard.readText());
  expect(shared).toMatchObject({ headers: [pair('X-Token')] });
});
