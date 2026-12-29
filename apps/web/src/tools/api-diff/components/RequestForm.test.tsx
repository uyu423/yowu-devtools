import { EditorView } from '@codemirror/view';
import { act, screen } from '@testing-library/react';
import { useEffect, useState, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { DEFAULT_STATE } from '../state';
import type { ApiDiffState, KeyValuePair } from '../types';
import { RequestForm } from './RequestForm';

const kv = (key: string, value: string): KeyValuePair => ({ id: `${key}:${value}`, key, value });

function setup(
  overrides: Partial<ApiDiffState> = {},
  props: Partial<ComponentProps<typeof RequestForm>> = {}
) {
  const onState = vi.fn<(state: ApiDiffState) => void>();
  const onChange = vi.fn();
  const onRun = vi.fn();
  const onStop = vi.fn();
  function Host() {
    const [state, setState] = useState<ApiDiffState>({
      ...DEFAULT_STATE,
      path: '/x',
      params: [kv('', '')],
      headers: [kv('', '')],
      ...overrides,
    });
    useEffect(() => onState(state), [state]);
    return (
      <RequestForm
        state={state}
        onChange={(part) => {
          onChange(part);
          setState((previous) => ({ ...previous, ...part }));
        }}
        showsMissing={false}
        isRunning={false}
        onRun={onRun}
        onStop={onStop}
        domainARef={null}
        domainBRef={null}
        pathRef={null}
        {...props}
      >
        <p>options</p>
      </RequestForm>
    );
  }
  return {
    ...renderApp(<Host />),
    onChange,
    onRun,
    onStop,
    state: () => onState.mock.lastCall![0],
  };
}
const pathInput = () => screen.getByRole('textbox', { name: 'Path' });
const editor = (container: HTMLElement) => container.querySelector<HTMLElement>('.cm-editor');

describe('path', () => {
  it('moves a pasted query into the parameters with one change when the field loses focus', async () => {
    const { user, state, onChange } = setup({
      path: '',
      params: [kv('page', '1'), kv('keep', 'me'), kv('', '')],
    });
    await user.click(pathInput());
    await user.paste('/s?page=2&q=a%20b');
    onChange.mockClear();
    await user.tab();
    expect(state().path).toBe('/s');
    expect(state().params.map((p) => [p.key, p.value])).toEqual([
      ['page', '2'],
      ['keep', 'me'],
      ['q', 'a b'],
    ]);
    expect(onChange).toHaveBeenCalledOnce();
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
    await user.type(screen.getByRole('textbox', { name: 'Domain A' }), 'https://a.dev');
    await user.type(screen.getByRole('textbox', { name: 'Domain B' }), 'https://b.dev');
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
    const title = (name: string) =>
      screen.getByRole('button', { name: new RegExp(`^${name}`) }).textContent;
    expect(title('Parameters')).toMatch(/^Parameters ?2$/);
    expect(title('Headers')).toMatch(/^Headers ?1$/);
  });

  it('offers a body for every method except GET', async () => {
    const { user, container, state } = setup();
    const choose = async (method: string) => {
      await user.click(screen.getByRole('button', { name: /^Method/ }));
      await user.click(screen.getByRole('option', { name: method }));
    };
    expect(editor(container)).toBeNull();
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      await choose(method);
      expect(state().method).toBe(method);
      expect(editor(container)).not.toBeNull();
    }
    act(() =>
      EditorView.findFromDOM(editor(container)!)!.dispatch({ changes: { from: 0, insert: '{"a":1}' } })
    );
    expect(state().body).toBe('{"a":1}');
    await choose('GET');
    expect(editor(container)).toBeNull();
  });

  it.each([
    ['light', false],
    ['dark', true],
  ])('shows the body editor in the %s theme of the page', (theme, isDark) => {
    localStorage.setItem(STORAGE_KEYS.common.theme, theme);
    const { container } = setup({ method: 'POST' });
    const view = EditorView.findFromDOM(editor(container)!)!;
    expect(view.state.facet(EditorView.darkTheme)).toBe(isDark);
  });

  it('names what is missing only after an attempt to run', () => {
    const incomplete = { domainA: 'https://a.dev', domainB: ' ', path: '' };
    const { unmount } = setup(incomplete);
    const invalid = () =>
      screen
        .getAllByRole('textbox')
        .filter((field) => field.getAttribute('aria-invalid') === 'true');
    expect(invalid()).toEqual([]);
    unmount();
    setup(incomplete, { showsMissing: true });
    expect(invalid()).toEqual([
      screen.getByRole('textbox', { name: 'Domain B' }),
      pathInput(),
    ]);
    expect(screen.getAllByText('Please enter both domains')).toHaveLength(1);
    expect(screen.getByText('Please enter a path')).toBeTruthy();
  });
});

describe('presets', () => {
  it.each([
    ['A', { domainA: 'https://prod.dev', domainB: '' }],
    ['B', { domainA: '', domainB: 'https://prod.dev' }],
  ])('fills domain %s from the preset list', async (side, expected) => {
    localStorage.setItem(
      STORAGE_KEYS.apiDiff.domainPresets,
      JSON.stringify({
        version: 1,
        presets: [{ id: '1', title: 'Prod', domain: 'https://prod.dev' }],
      })
    );
    const { user, state } = setup();
    await user.click(screen.getByRole('button', { name: `Presets: Domain ${side}` }));
    expect(screen.getByRole('dialog', { name: `Domain Presets - Domain ${side}` })).toBeTruthy();
    await user.click(screen.getByText('Prod'));
    expect(state()).toMatchObject(expected);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

it('runs from the button, which turns into Stop while running', async () => {
  const { user, onRun, unmount } = setup();
  await user.click(screen.getByRole('button', { name: 'Execute' }));
  expect(onRun).toHaveBeenCalledOnce();
  unmount();
  const running = setup({}, { isRunning: true });
  expect(screen.queryByRole('button', { name: 'Execute' })).toBeNull();
  await running.user.click(screen.getByRole('button', { name: 'Stop' }));
  expect(running.onStop).toHaveBeenCalledOnce();
  expect(running.onRun).not.toHaveBeenCalled();
});
