import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildShareHash, decodeSharePayload } from '@/lib/shareUrl';
import { forgetKeys } from '@/lib/toolKey';
import { leavePage, readStoredTool } from '@/test/leavePage';
import { renderApp } from '@/test/renderApp';
import { hashTool } from './hash';
import { jwtDecoderTool } from './jwt-decoder';
import { jwtEncoderTool } from './jwt-encoder';

const KEY = 'my-secret-key-123';
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.x';

/** Each tool with a secret key: its field in the state and on the page */
const TOOLS = {
  hash: {
    Component: hashTool.Component,
    field: 'hmacKeyText',
    label: 'HMAC Key',
    state: { mode: 'hmac', text: 'abc' },
  },
  'jwt-decoder': {
    Component: jwtDecoderTool.Component,
    field: 'verifyKey',
    label: 'Verification Key',
    state: { token: TOKEN },
  },
  'jwt-encoder': {
    Component: jwtEncoderTool.Component,
    field: 'secretKey',
    label: 'Secret Key',
    state: {
      headerJson: '{"alg":"HS256"}',
      payloadJson: '{"a":1}',
      algorithm: 'HS256',
    },
  },
};
type ToolId = keyof typeof TOOLS;

const LEGACY = 'Your saved key has been removed from the browser';

const store = (id: ToolId, state: object) =>
  localStorage.setItem(
    `yowu-devtools:${id}:state`,
    JSON.stringify({ state, updatedAt: 1767225600000 })
  );
/** Everything the browser keeps, whatever the name, also after the page is left */
const allStored = () => {
  leavePage();
  return [localStorage, sessionStorage]
    .flatMap((storage) =>
      Object.keys(storage).map((key) => `${key}=${storage.getItem(key)}`)
    )
    .join('\n');
};

describe.each(Object.keys(TOOLS) as ToolId[])('the key of %s', (id) => {
  const { Component, field, label, state } = TOOLS[id];
  // Not the button with the explanation, which has the same name
  const keyField = () =>
    screen.getByLabelText<HTMLInputElement>(label, {
      selector: 'input, textarea',
    });
  const remember = () =>
    screen.getByRole('switch', { name: 'Remember the key in this browser' });
  const type = (value: string) =>
    fireEvent.change(keyField(), { target: { value } });
  const open = (entry = `/${id}/`) => renderApp(<Component />, entry);

  it('is not stored, but kept until the page is closed', () => {
    store(id, state);
    const { unmount } = open();
    expect(remember().getAttribute('aria-checked')).toBe('false');
    type(KEY);
    expect(allStored()).not.toContain(KEY);
    expect(readStoredTool(id).state).toMatchObject(state);
    expect(readStoredTool(id).state).not.toHaveProperty(field);

    // Another tool and back
    unmount();
    const { unmount: close } = open();
    expect(keyField().value).toBe(KEY);
    expect(screen.queryByText(LEGACY)).toBeNull();

    // A new visit
    close();
    forgetKeys();
    open();
    expect(keyField().value).toBe('');
  });

  it('is stored only while the switch is on', async () => {
    store(id, state);
    const { user, unmount } = open();
    type(KEY);
    await user.click(remember());
    expect(readStoredTool(id).state[field]).toBe(KEY);
    expect(screen.getByText(/^The key is saved unencrypted/)).toBeTruthy();

    unmount();
    forgetKeys();
    const { user: next } = open();
    expect(keyField().value).toBe(KEY);
    expect(remember().getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByText(LEGACY)).toBeNull();

    await next.click(remember());
    // At once, not only when the page is left
    expect(localStorage.getItem(`yowu-devtools:${id}:state`)).not.toContain(KEY);
    expect(allStored()).not.toContain(KEY);
    expect(keyField().value).toBe(KEY);
  });

  it('of an earlier version works for one visit and leaves the storage', () => {
    store(id, { ...state, [field]: KEY, unknown: 1 });
    const { unmount } = open();
    expect(keyField().value).toBe(KEY);
    expect(screen.getByText(LEGACY)).toBeTruthy();
    // Nothing else has changed
    expect(readStoredTool(id)).toEqual({
      state: { ...state, unknown: 1 },
      updatedAt: 1767225600000,
    });
    expect(allStored()).not.toContain(KEY);

    unmount();
    const { unmount: close } = open();
    expect(keyField().value).toBe(KEY);
    expect(screen.getByText(LEGACY)).toBeTruthy();
    type('another key');
    expect(screen.queryByText(LEGACY)).toBeNull();

    close();
    forgetKeys();
    open();
    expect(keyField().value).toBe('');
    expect(screen.queryByText(LEGACY)).toBeNull();
  });

  it('of an earlier version stays if the user turns the switch on', async () => {
    store(id, { ...state, [field]: KEY });
    const { user, unmount } = open();
    await user.click(remember());
    expect(screen.queryByText(LEGACY)).toBeNull();
    unmount();
    forgetKeys();
    open();
    expect(keyField().value).toBe(KEY);
  });

  it('is deleted by a reset, but not the choice to store it', async () => {
    store(id, { ...state, [field]: KEY });
    localStorage.setItem(`yowu-devtools:${id}:remember-key`, 'true');
    const { user, unmount } = open();
    await user.click(screen.getByRole('button', { name: 'Reset Tool' }));
    expect(allStored()).not.toContain(KEY);
    expect(localStorage.getItem(`yowu-devtools:${id}:remember-key`)).toBe('true');
    unmount();
    store(id, state);
    open();
    expect(keyField().value).toBe('');
    expect(remember().getAttribute('aria-checked')).toBe('true');
  });

  it.each([
    ['Copy without secrets', undefined],
    ['Copy with secrets', KEY],
  ])('and a share link: %s', async (button, shared) => {
    store(id, state);
    const { user } = open();
    type(KEY);
    await user.click(screen.getByRole('button', { name: 'Share State' }));
    const dialog = screen.getByRole('dialog');
    const notice = within(dialog).getByText('Secrets found').parentElement!;
    expect(
      within(notice).getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual([`${field} (key)`]);
    expect(dialog.outerHTML).not.toContain(KEY);

    await user.click(within(dialog).getByRole('button', { name: button }));
    let link = '';
    await waitFor(async () => {
      link = await navigator.clipboard.readText();
      expect(link).toContain('#d=');
    });
    const payload = decodeSharePayload<Record<string, unknown>>(
      new URLSearchParams(new URL(link).hash.slice(1)).get('d')!,
      id
    )!;
    expect(payload).toMatchObject(state);
    expect(payload[field]).toBe(shared);
  });

  it('is read from an old link, which stores nothing', () => {
    const hash = buildShareHash({
      v: 1,
      tool: id,
      state: { ...state, [field]: KEY },
    });
    open(`/${id}/${hash}`);
    expect(keyField().value).toBe(KEY);
    expect(allStored()).not.toContain(KEY);
    // A change of something else stores the rest only
    type(`${KEY}4`);
    expect(allStored()).not.toContain(KEY);
  });

  it('is hidden until the user shows it', async () => {
    store(id, state);
    const { user } = open();
    type(KEY);
    const isHidden = () =>
      keyField().type === 'password' ||
      keyField().className.includes('-webkit-text-security');
    expect(isHidden()).toBe(true);
    expect(keyField().getAttribute('autocomplete')).toBe('off');
    await user.click(screen.getByRole('button', { name: 'Show key' }));
    expect(isHidden()).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Hide key' }));
    expect(isHidden()).toBe(true);
  });
});

it('shows a public key, which is no secret', () => {
  store('jwt-decoder', { token: TOKEN });
  renderApp(<jwtDecoderTool.Component />);
  const field = screen.getByLabelText<HTMLTextAreaElement>('Verification Key', {
    selector: 'textarea',
  });
  fireEvent.change(field, {
    target: { value: '-----BEGIN PUBLIC KEY-----\nabc' },
  });
  expect(field.className).not.toContain('-webkit-text-security');
  expect(screen.getByRole('button', { name: 'Show key' })).toHaveProperty(
    'disabled',
    true
  );
});
