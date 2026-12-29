import { screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import { expect, it, vi } from 'vitest';
import { isJsonDocument } from '@/lib/isJsonDocument';
import { renderApp } from '@/test/renderApp';
import { KeyValueTable, type KeyValueRow } from './KeyValueTable';

const ROWS: KeyValueRow[] = [
  { key: 'q', value: 'x' },
  { key: '', value: '' },
  { key: 'off', value: '1', note: 'disabled' },
  { key: 'next', value: 'https://yowu.dev/' },
  { key: 'meta', value: '{"a":[1]}' },
  { key: 'photo', value: '', note: 'File', warning: 'Choose the file again' },
];

const setup = (props: Partial<Parameters<typeof KeyValueTable>[0]> = {}, path?: string) =>
  renderApp(
    <KeyValueTable
      rows={ROWS}
      label="Parameters"
      formatRow={({ key, value }) => `${key}=${value}`}
      {...props}
    />,
    path
  );
const row = (name: RegExp) => within(screen.getByRole('row', { name }));
const texts = (name: RegExp) =>
  row(name)
    .getAllByRole('cell')
    .slice(0, 2)
    .map((cell) => cell.textContent);

it('shows names, values, notes and warnings', () => {
  setup();
  expect(screen.getByRole('table', { name: 'Parameters' })).toBeTruthy();
  expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    'Key',
    'Value',
    'Actions',
  ]);
  expect(texts(/^q /)).toEqual(['q', 'x']);
  expect(texts(/^\(empty\)/)).toEqual(['(empty)', '(empty)']);
  expect(texts(/^off/)).toEqual(['offdisabled', '1']);
  expect(texts(/^photo/)).toEqual(['photoFile', 'Choose the file again']);
});

it('links web addresses without passing on the page', () => {
  setup();
  const link = screen.getByRole('link');
  expect(link.getAttribute('href')).toBe('https://yowu.dev/');
  expect(link.getAttribute('rel')).toContain('noopener');
});

it('copies one row and names it in the button and the message', async () => {
  const success = vi.spyOn(toast, 'success');
  const { user } = setup({ copyMessage: 'Copied "{key}"' });
  await user.click(screen.getByRole('button', { name: 'Copy q' }));
  expect(await navigator.clipboard.readText()).toBe('q=x');
  expect(success).toHaveBeenCalledExactlyOnceWith('Copied "q"');
  expect(row(/^photo/).queryByRole('button')).toBeNull();
});

it('opens a JSON value in the JSON Viewer in the language of the page', async () => {
  const { user, location } = setup({}, '/ko-KR/');
  await user.click(screen.getByRole('button', { name: 'JSON Viewer에서 열기' }));
  expect(location().pathname).toBe('/ko-KR/json/');
  expect(location().state).toMatchObject({ tool: 'json', input: '{"a":[1]}' });
});

it('has no buttons without a text to copy, and its own name for the first column', () => {
  setup({ formatRow: undefined, keyLabel: 'Header' });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    'Header',
    'Value',
  ]);
});

it.each([
  ['{"a":1}', true],
  [' [1] ', true],
  ['{oops}', false],
  ['12', false],
  ['"text"', false],
  ['', false],
])('takes %s for a JSON document: %s', (value, expected) => {
  expect(isJsonDocument(value)).toBe(expected);
});
