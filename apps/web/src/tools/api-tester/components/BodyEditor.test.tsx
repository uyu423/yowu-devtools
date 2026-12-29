import { act, fireEvent, screen } from '@testing-library/react';
import { EditorView } from '@uiw/react-codemirror';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import type { FormDataItem, RequestBody } from '../types';
import { BodyEditor } from './BodyEditor';

// jsdom has no text layout, which CodeMirror asks for
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;

/** Renders the editor with real state; `body()` returns the latest value. */
function setup(initial: RequestBody, disabled = false) {
  const onChange = vi.fn<(body: RequestBody) => void>();
  let current = initial;
  function Host() {
    const [body, setBody] = useState(initial);
    return (
      <BodyEditor
        body={body}
        disabled={disabled}
        onChange={(next) => {
          current = next;
          onChange(next);
          setBody(next);
        }}
      />
    );
  }
  const { user } = renderApp(<Host />);
  const click = (name: string) => user.click(screen.getByRole('button', { name }));
  const chooseType = async (name: string) => {
    await user.click(screen.getByRole('button', { name: /^Type / }));
    await user.click(screen.getByRole('option', { name }));
  };
  return { user, click, chooseType, onChange, body: () => current };
}

const editor = () =>
  EditorView.findFromDOM(document.querySelector<HTMLElement>('.cm-editor')!)!;

const row = (overrides: Partial<FormDataItem>): FormDataItem => ({
  id: 'a',
  key: 'k',
  type: 'text',
  textValue: 'v',
  ...overrides,
});

describe('body types', () => {
  it('says that a request without body has none', () => {
    setup({ kind: 'none' });
    expect(screen.getByText('This request does not have a body')).toBeTruthy();
  });

  it('starts each type with an empty value', async () => {
    const { chooseType, body } = setup({ kind: 'none' });
    await chooseType('raw');
    expect(body()).toEqual({ kind: 'text', text: '' });
    await chooseType('none');
    expect(body()).toEqual({ kind: 'none' });
    await chooseType('JSON');
    expect(body()).toMatchObject({ kind: 'json' });
    expect(JSON.parse((body() as { text: string }).text)).toEqual({});
    await chooseType('x-www-form-urlencoded');
    expect(body()).toMatchObject({
      kind: 'urlencoded',
      items: [{ key: '', value: '', enabled: true }],
    });
    await chooseType('form-data');
    expect(body()).toMatchObject({
      kind: 'multipart',
      items: [{ key: '', type: 'text', textValue: '' }],
    });
  });

  it('keeps the text when switching between raw and JSON', async () => {
    const { chooseType, body } = setup({ kind: 'text', text: '[1]' });
    await chooseType('JSON');
    expect(body()).toEqual({ kind: 'json', text: '[1]' });
    await chooseType('raw');
    expect(body()).toEqual({ kind: 'text', text: '[1]' });
  });

  it.each<[string, RequestBody]>([
    [
      'x-www-form-urlencoded',
      { kind: 'urlencoded', items: [{ id: 'a', key: 'k', value: 'v', enabled: true }] },
    ],
    ['form-data', { kind: 'multipart', items: [row({})] }],
  ])('keeps the fields when %s is chosen again', async (name, initial) => {
    const { user, body } = setup(initial);
    // The first one is the type of the body, not of a field
    await user.click(screen.getAllByRole('button', { name: /^Type / })[0]);
    await user.click(screen.getByRole('option', { name }));
    expect(body()).toEqual(initial);
  });

  it('cannot be changed while disabled', async () => {
    const { click, onChange } = setup({ kind: 'json', text: '{"a":1}' }, true);
    await click('Type JSON');
    expect(screen.queryByRole('option')).toBeNull();
    await click('Minify');
    expect(onChange).not.toHaveBeenCalled();
    expect(editor().contentDOM.getAttribute('contenteditable')).toBe('false');
  });
});

describe('text and JSON', () => {
  it.each(['light', 'dark'])('reports edited text in the %s theme', (theme) => {
    localStorage.setItem(STORAGE_KEYS.common.theme, theme);
    const { body } = setup({ kind: 'text', text: 'Hello' });
    expect(editor().state.doc.toString()).toBe('Hello');
    act(() => editor().dispatch({ changes: { from: 5, insert: ' world' } }));
    expect(body()).toEqual({ kind: 'text', text: 'Hello world' });
  });

  it('formats and minifies JSON', async () => {
    const { click, body } = setup({ kind: 'json', text: '{"a":[1]}' });
    expect(screen.getByText('Valid JSON')).toBeTruthy();
    await click('Format');
    expect(body()).toEqual({
      kind: 'json',
      text: '{\n  "a": [\n    1\n  ]\n}',
    });
    await click('Minify');
    expect(body()).toEqual({ kind: 'json', text: '{"a":[1]}' });
  });

  it('keeps the digits of large numbers, because the text is sent', async () => {
    const { click, body } = setup({ kind: 'json', text: '{"id":12345678901234567890}' });
    await click('Format');
    expect(body()).toEqual({ kind: 'json', text: '{\n  "id": 12345678901234567890\n}' });
    await click('Minify');
    expect(body()).toEqual({ kind: 'json', text: '{"id":12345678901234567890}' });
  });

  it('shows the syntax error and blocks formatting of invalid JSON', () => {
    setup({ kind: 'json', text: '{"a":}' });
    expect(screen.queryByText('Valid JSON')).toBeNull();
    expect(screen.getByText(/unexpected token/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Format' })).toHaveProperty(
      'disabled',
      true
    );
  });
});

describe('form fields', () => {
  it('edits urlencoded fields', () => {
    const { body } = setup({
      kind: 'urlencoded',
      items: [{ id: 'a', key: 'k', value: 'v', enabled: true }],
    });
    fireEvent.change(screen.getByPlaceholderText('Value'), {
      target: { value: 'new' },
    });
    expect(body()).toEqual({
      kind: 'urlencoded',
      items: [{ id: 'a', key: 'k', value: 'new', enabled: true }],
    });
  });

  it('edits one multipart field without touching the others', () => {
    const other = row({ id: 'b', key: 'other', textValue: undefined });
    const { body } = setup({ kind: 'multipart', items: [row({}), other] });
    fireEvent.change(screen.getByDisplayValue('k'), { target: { value: 'title' } });
    fireEvent.change(screen.getByDisplayValue('v'), { target: { value: 'Hi' } });
    expect(body()).toEqual({
      kind: 'multipart',
      items: [row({ key: 'title', textValue: 'Hi' }), other],
    });
  });

  // jsdom has no layout, so this only checks the rules that let the fields shrink
  it('sizes multipart fields by the width of the editor', () => {
    setup({ kind: 'multipart', items: [row({})] });
    for (const field of screen.getAllByRole('textbox')) {
      const line = field.parentElement!;
      expect(line.className).toContain('grid-cols-[minmax(0,1fr)_2rem]');
      expect(line.parentElement!.className).toContain('[container-type:inline-size]');
      expect(field.className).toContain('w-full');
    }
  });

  it('adds and removes text and file fields', async () => {
    const { user, click, body } = setup({ kind: 'multipart', items: [] });
    await click('+ Add Text');
    await click('+ Add File');
    const types = () =>
      (body() as { items: FormDataItem[] }).items.map((item) => item.type);
    expect(types()).toEqual(['text', 'file']);
    await user.click(screen.getAllByRole('button', { name: /^Remove/ })[0]);
    expect(types()).toEqual(['file']);
  });

  it('attaches the chosen file as base64', async () => {
    const { user, body } = setup({ kind: 'multipart', items: [row({})] });
    await user.click(screen.getByRole('button', { name: 'Type Text' }));
    await user.click(screen.getByRole('option', { name: 'File' }));
    expect(screen.getByText('No file chosen')).toBeTruthy();
    const file = new File([new Uint8Array([0, 255, 16])], 'a.png', {
      type: 'image/png',
    });
    await user.upload(screen.getByLabelText('Choose File'), file);
    expect(await screen.findByText('a.png')).toBeTruthy();
    expect((body() as { items: FormDataItem[] }).items[0]).toMatchObject({
      type: 'file',
      fileName: 'a.png',
      fileData: 'AP8Q',
      mimeType: 'image/png',
    });
  });

  it('keeps the field unchanged when the file dialog is cancelled', () => {
    const { onChange } = setup({ kind: 'multipart', items: [row({ type: 'file' })] });
    fireEvent.change(screen.getByLabelText('Choose File'), {
      target: { files: [] },
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});
