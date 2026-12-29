import { EditorView } from '@codemirror/view';
import { act, screen, waitFor, within } from '@testing-library/react';
import { useEffect, useState, type ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { KeyValuePair } from '../types';
import { TopSharedPanel } from '.';

type Props = ComponentProps<typeof TopSharedPanel>;
type FormState = Pick<
  Props,
  'domainA' | 'domainB' | 'method' | 'path' | 'params' | 'headers' | 'body' | 'includeCookies'
>;
const kv = (key: string, value: string): KeyValuePair => ({ id: `${key}:${value}`, key, value });

function setup(overrides: Partial<Props> = {}) {
  const onState = vi.fn<(state: FormState) => void>();
  const on = { onExecute: vi.fn(), onCheckExtension: vi.fn(), onAddPreset: vi.fn() };
  function Host() {
    const [state, setState] = useState<FormState>({
      domainA: '',
      domainB: '',
      method: 'GET',
      path: '/x',
      params: [kv('', '')],
      headers: [kv('', '')],
      body: '',
      includeCookies: false,
      ...overrides,
    });
    useEffect(() => onState(state), [state]);
    const set = (key: string) => (value: unknown) => setState((prev) => ({ ...prev, [key]: value }));
    return (
      <TopSharedPanel
        isExecuting={false}
        presets={[{ id: '1', title: 'Prod', domain: 'https://prod.dev' }]}
        onRemovePreset={vi.fn()}
        onClearAllPresets={vi.fn()}
        onExportPresets={vi.fn()}
        onImportPresets={vi.fn()}
        extensionStatus="not-installed"
        {...on}
        {...state}
        onDomainAChange={set('domainA')}
        onDomainBChange={set('domainB')}
        onMethodChange={set('method')}
        onPathChange={set('path')}
        onParamsChange={set('params')}
        onHeadersChange={set('headers')}
        onBodyChange={set('body')}
        onIncludeCookiesChange={set('includeCookies')}
      />
    );
  }
  return { ...renderApp(<Host />), ...on, state: () => onState.mock.lastCall![0] };
}
const pathInput = () => screen.getByPlaceholderText('/api/v1/example');
const editor = (container: HTMLElement) => container.querySelector<HTMLElement>('.cm-editor');

afterEach(() => document.documentElement.classList.remove('dark'));

describe('path', () => {
  it('moves a pasted query into the parameters when the field loses focus', async () => {
    const { user, state } = setup({
      path: '',
      params: [kv('page', '1'), kv('keep', 'me'), kv('', '')],
    });
    await user.click(pathInput());
    await user.paste('/s?page=2&q=a%20b');
    await user.tab();
    expect(state().path).toBe('/s');
    expect(state().params.map((p) => [p.key, p.value])).toEqual([
      ['keep', 'me'],
      ['page', '2'],
      ['q', 'a b'],
    ]);
  });

  it('does the same on Enter but not on other keys', async () => {
    const { user, state } = setup({ path: '/s' });
    await user.type(pathInput(), '?a=1');
    expect(state().path).toBe('/s?a=1');
    await user.keyboard('{Enter}');
    expect(state().path).toBe('/s');
    expect(state().params).toMatchObject([{ key: 'a', value: '1' }]);
  });

  it('drops a lone question mark and leaves the parameters alone', async () => {
    const { user, state } = setup({ path: '/s?', params: [kv('a', '1')] });
    await user.click(pathInput());
    await user.tab();
    expect(state().path).toBe('/s');
    expect(state().params).toEqual([kv('a', '1')]);
  });
});

describe('request fields', () => {
  it('edits both domains, parameters and headers', async () => {
    const { user, state } = setup();
    await user.type(screen.getByPlaceholderText('https://api-a.example.com'), 'https://a.dev');
    await user.type(screen.getByPlaceholderText('https://api-b.example.com'), 'https://b.dev');
    await user.type(screen.getByLabelText('Parameter'), 'q');
    await user.type(screen.getByLabelText('Header'), 'X-Id');
    expect(state()).toMatchObject({
      domainA: 'https://a.dev',
      domainB: 'https://b.dev',
      params: [{ key: 'q' }],
      headers: [{ key: 'X-Id' }],
    });
  });

  it('counts only rows that are filled in', () => {
    setup({ params: [kv('a', ''), kv('', 'b'), kv(' ', '')], headers: [kv('h', '1')] });
    expect(screen.getByText('Parameters').textContent).toBe('Parameters(2)');
    expect(screen.getByText('Headers').textContent).toBe('Headers(1)');
  });

  it('offers a body for every method except GET', async () => {
    const { user, container, state } = setup();
    expect(editor(container)).toBeNull();
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      await user.selectOptions(screen.getByDisplayValue(/^[A-Z]+$/), method);
      expect(state().method).toBe(method);
      expect(editor(container)).not.toBeNull();
    }
    act(() =>
      EditorView.findFromDOM(editor(container)!)!.dispatch({ changes: { from: 0, insert: '{"a":1}' } })
    );
    expect(state().body).toBe('{"a":1}');
    await user.selectOptions(screen.getByDisplayValue(/^[A-Z]+$/), 'GET');
    expect(editor(container)).toBeNull();
  });

  it('switches the body editor with the page theme', async () => {
    const { container } = setup({ method: 'POST' });
    const light = editor(container)!.className;
    act(() => document.documentElement.classList.add('dark'));
    await waitFor(() => expect(editor(container)!.className).not.toBe(light));
  });
});

describe('presets', () => {
  it.each([
    ['A', 0, { domainA: 'https://prod.dev', domainB: '' }],
    ['B', 1, { domainA: '', domainB: 'https://prod.dev' }],
  ])('fills domain %s from the preset list', async (side, index, expected) => {
    const { user, state } = setup();
    await user.click(screen.getAllByTitle('Select from presets')[index]);
    expect(screen.getByRole('dialog', { name: `Domain Presets - Domain ${side}` })).toBeTruthy();
    await user.click(screen.getByText('Prod'));
    expect(state()).toMatchObject(expected);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('execution and extension', () => {
  it('runs from the button, which turns into Cancel while running', async () => {
    const { user, onExecute, unmount } = setup();
    await user.click(screen.getByRole('button', { name: 'Execute' }));
    expect(onExecute).toHaveBeenCalledOnce();
    unmount();
    const running = setup({ isExecuting: true });
    expect(screen.queryByRole('button', { name: 'Execute' })).toBeNull();
    await running.user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(running.onExecute).toHaveBeenCalledOnce();
  });

  it('offers cookies only with a connected extension', async () => {
    const { user, state, unmount } = setup({ extensionStatus: 'connected' });
    await user.click(screen.getByRole('checkbox', { name: 'Include Cookies' }));
    expect(state().includeCookies).toBe(true);
    unmount();
    const { onCheckExtension, user: other, container } = setup();
    expect(within(container).queryByRole('checkbox')).toBeNull();
    await other.click(screen.getByRole('button', { name: 'Not Connected' }));
    expect(onCheckExtension).toHaveBeenCalledOnce();
  });
});
