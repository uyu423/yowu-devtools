import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { KeyValueItem } from '../types';
import { KeyValueEditor } from './KeyValueEditor';

const items: KeyValueItem[] = [
  { id: 'a', key: 'Accept', value: '*/*', enabled: true },
  { id: 'b', key: 'X-Id', value: '7', enabled: false },
];

function setup(props: Partial<Parameters<typeof KeyValueEditor>[0]> = {}) {
  const onChange = vi.fn<(items: KeyValueItem[]) => void>();
  renderApp(<KeyValueEditor items={items} onChange={onChange} {...props} />);
  return onChange;
}

describe('KeyValueEditor', () => {
  it('shows every row with its state', () => {
    setup();
    expect(screen.getByDisplayValue('Accept')).toBeTruthy();
    expect(screen.getByDisplayValue('7')).toBeTruthy();
    expect(
      screen.getAllByRole('checkbox').map((box) => (box as HTMLInputElement).checked)
    ).toEqual([true, false]);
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
    const onChange = setup();
    fireEvent.change(screen.getByDisplayValue('X-Id'), {
      target: { value: 'X-Name' },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      items[0],
      { ...items[1], key: 'X-Name' },
    ]);
    fireEvent.change(screen.getByDisplayValue('*/*'), {
      target: { value: 'text/csv' },
    });
    expect(onChange).toHaveBeenLastCalledWith([
      { ...items[0], value: 'text/csv' },
      items[1],
    ]);
    await userEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(onChange).toHaveBeenLastCalledWith([
      items[0],
      { ...items[1], enabled: true },
    ]);
  });

  it('adds an empty enabled row at the end', async () => {
    const onChange = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith([
      ...items,
      { id: expect.any(String), key: '', value: '', enabled: true },
    ]);
  });

  it('removes the chosen row', async () => {
    const onChange = setup();
    const [removeFirst] = screen.getAllByRole('button', { name: 'Remove' });
    await userEvent.click(removeFirst);
    expect(onChange).toHaveBeenCalledExactlyOnceWith([items[1]]);
  });

  // jsdom has no layout, so this only checks the rules that let the fields shrink
  it('sizes the fields by the width of the editor', () => {
    setup();
    for (const field of screen.getAllByRole('textbox')) {
      const row = field.parentElement!;
      expect(row.className).toContain('grid-cols-[1.75rem_minmax(0,1fr)]');
      expect(row.parentElement!.className).toContain('[container-type:inline-size]');
      expect(field.className).toContain('w-full');
    }
  });

  it('suggests keys and values', () => {
    setup({
      items: [items[0]],
      keyPlaceholder: 'Header',
      keyAutocomplete: ['Accept', 'Cookie'],
      valueAutocomplete: ['text/plain'],
    });
    const suggestions = (input: HTMLElement) =>
      [...(input as HTMLInputElement).list!.options].map((option) => option.value);
    expect(suggestions(screen.getByPlaceholderText('Header'))).toEqual([
      'Accept',
      'Cookie',
    ]);
    expect(suggestions(screen.getByPlaceholderText('Value'))).toEqual([
      'text/plain',
    ]);
  });

  it('cannot be edited while disabled', async () => {
    const onChange = setup({ disabled: true });
    for (const control of [
      ...screen.getAllByRole('button'),
      ...screen.getAllByRole('checkbox'),
    ]) {
      await userEvent.click(control);
    }
    await userEvent.type(screen.getByDisplayValue('Accept'), 'x');
    expect(onChange).not.toHaveBeenCalled();
  });
});
