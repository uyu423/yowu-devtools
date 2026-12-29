import { screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { KeyValueEditor, type EditableRow } from './KeyValueEditor';

const SWITCHABLE: EditableRow[] = [
  { id: 'a', key: 'Accept', value: '*/*', enabled: true },
  { id: 'b', key: 'X-Id', value: '7', enabled: false },
];
const PLAIN: EditableRow[] = [
  { id: '0', key: 'k0', value: 'v0' },
  { id: '1', key: 'k1', value: 'v1' },
];

type Props = Partial<Parameters<typeof KeyValueEditor<EditableRow>>[0]>;

function setup(props: Props = {}, path?: string) {
  const onChange = vi.fn<(items: EditableRow[]) => void>();
  let count = 0;
  function Host() {
    const [items, setItems] = useState(props.items ?? SWITCHABLE);
    return (
      <KeyValueEditor
        createItem={() => ({ id: `new-${++count}`, key: '', value: '', enabled: true })}
        {...props}
        items={items}
        onChange={(next) => {
          onChange(next);
          setItems(next);
        }}
      />
    );
  }
  return { onChange, ...renderApp(<Host />, path) };
}

describe('KeyValueEditor', () => {
  it('shows every row with its state', () => {
    setup();
    expect(screen.getByDisplayValue('Accept')).toBeTruthy();
    expect(screen.getByDisplayValue('7')).toBeTruthy();
    expect(
      screen.getAllByRole('checkbox').map((box) => box.getAttribute('aria-checked'))
    ).toEqual(['true', 'false']);
    for (const [role, name] of [
      ['checkbox', 'Enable'],
      ['textbox', 'Key'],
      ['textbox', 'Value'],
      ['button', 'Remove'],
    ]) {
      expect(screen.getAllByRole(role, { name })).toHaveLength(2);
    }
  });

  it('changes only the edited row', async () => {
    const { user, onChange } = setup();
    await user.type(screen.getByDisplayValue('X-Id'), 's');
    expect(onChange).toHaveBeenLastCalledWith([
      SWITCHABLE[0],
      { ...SWITCHABLE[1], key: 'X-Ids' },
    ]);
    await user.type(screen.getByDisplayValue('*/*'), '!');
    await user.click(screen.getAllByRole('checkbox')[1]);
    expect(onChange).toHaveBeenLastCalledWith([
      { ...SWITCHABLE[0], value: '*/*!' },
      { id: 'b', key: 'X-Ids', value: '7', enabled: true },
    ]);
  });

  it('adds an empty row at the end and moves the focus to its name', async () => {
    const { user, onChange } = setup();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith([
      ...SWITCHABLE,
      { id: 'new-1', key: '', value: '', enabled: true },
    ]);
    expect(document.activeElement).toBe(screen.getAllByRole('textbox', { name: 'Key' })[2]);
    await user.keyboard('page');
    expect(onChange.mock.lastCall![0][2].key).toBe('page');
  });

  it('removes the chosen row and keeps the focus in the editor', async () => {
    const { user, onChange } = setup();
    await user.click(screen.getAllByRole('button', { name: 'Remove' })[0]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith([SWITCHABLE[1]]);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add' }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByText('Value')).toBeNull();
  });

  it('has no checkboxes for rows that cannot be switched off', async () => {
    const { user, onChange } = setup({ items: PLAIN });
    expect(screen.queryByRole('checkbox')).toBeNull();
    await user.type(screen.getAllByRole('textbox', { name: 'Value' })[0], '?');
    expect(onChange).toHaveBeenLastCalledWith([{ ...PLAIN[0], value: 'v0?' }, PLAIN[1]]);
  });

  it('can always leave an empty row', async () => {
    const { user, onChange } = setup({
      items: PLAIN,
      keepsOneRow: true,
      createItem: () => ({ id: 'empty', key: '', value: '' }),
    });
    await user.click(screen.getAllByRole('button', { name: 'Remove' })[0]);
    expect(onChange).toHaveBeenLastCalledWith([PLAIN[1]]);
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onChange).toHaveBeenLastCalledWith([{ id: 'empty', key: '', value: '' }]);
  });

  it('stops at the limit until a row is removed', async () => {
    const { user } = setup({ limit: { count: 2, message: 'Only 2' }, addLabel: 'Add header' });
    const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Add header' });
    expect(add.disabled).toBe(true);
    expect(screen.getByText('Only 2')).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Remove' })[0]);
    expect(add.disabled).toBe(false);
    expect(document.activeElement).toBe(add);
    expect(screen.queryByText('Only 2')).toBeNull();
  });

  // jsdom has no layout, so this only checks the rules that let the fields shrink
  it.each([
    ['with checkboxes', SWITCHABLE, 'grid-cols-[2rem_minmax(0,1fr)]'],
    ['without checkboxes', PLAIN, 'grid-cols-[minmax(0,1fr)_2rem]'],
  ])('sizes the fields by the width of the editor %s', (_name, items, columns) => {
    setup({ items });
    for (const field of screen.getAllByRole('textbox')) {
      const row = field.parentElement!;
      expect(row.className).toContain(columns);
      expect(row.parentElement!.className).toContain('[container-type:inline-size]');
      expect(field.className).toContain('w-full');
    }
  });

  it('suggests keys and values', () => {
    setup({
      items: [SWITCHABLE[0]],
      keyLabel: 'Header',
      keySuggestions: ['Accept', 'Cookie'],
      valueSuggestions: ['text/plain'],
    });
    // A field with suggestions is a combobox
    const suggestions = (name: string) =>
      [...screen.getByRole<HTMLInputElement>('combobox', { name }).list!.options].map(
        (option) => option.value
      );
    expect(suggestions('Header')).toEqual(['Accept', 'Cookie']);
    expect(suggestions('Value')).toEqual(['text/plain']);
  });

  it('cannot be edited while disabled', async () => {
    const { user, onChange } = setup({ disabled: true });
    for (const control of [
      ...screen.getAllByRole('button'),
      ...screen.getAllByRole('checkbox'),
    ]) {
      await user.click(control);
    }
    await user.type(screen.getByDisplayValue('Accept'), 'x');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('names its buttons and fields in the language of the page', () => {
    setup({ items: [PLAIN[0]] }, '/ko-KR/');
    expect(screen.getByRole('textbox', { name: '키' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: '값' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '삭제' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '추가' })).toBeTruthy();
  });
});
