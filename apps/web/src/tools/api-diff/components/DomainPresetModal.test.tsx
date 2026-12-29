import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, expect, it, vi } from 'vitest';
import type { PresetImportResult } from '@/hooks/createPresetStore';
import { renderApp } from '@/test/renderApp';
import { DomainPresetModal } from './DomainPresetModal';

const presets = [
  { id: '1', title: 'Production', domain: 'https://api.dev' },
  { id: '2', title: 'Staging', domain: 'https://stg.dev' },
];

function setup(list = presets) {
  const on = {
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onAddPreset: vi.fn(),
    onRemovePreset: vi.fn(),
    onClearAll: vi.fn(),
    onExport: vi.fn(),
    onImport: vi.fn<(file: File) => Promise<PresetImportResult>>(),
  };
  const view = renderApp(<DomainPresetModal isOpen presets={list} targetSide="B" {...on} />);
  return { ...view, ...on };
}
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

it('adds a preset with the button and with Enter, then empties the form', async () => {
  const { user, onAddPreset } = setup([]);
  expect(screen.getByRole('dialog', { name: 'Domain Presets - Domain B' })).toBeTruthy();
  expect(screen.getByText(/No presets saved yet/)).toBeTruthy();
  const title = screen.getByPlaceholderText<HTMLInputElement>('Title (e.g., Production)');
  const domain = screen.getByRole<HTMLInputElement>('textbox', { name: 'Domain B' });
  expect(domain.placeholder).toBe('https://api.example.com');
  await user.type(title, 'QA');
  await user.type(domain, 'https://qa.dev');
  await user.click(button('Add'));
  expect(onAddPreset).toHaveBeenLastCalledWith('QA', 'https://qa.dev');
  expect([title.value, domain.value]).toEqual(['', '']);
  await user.type(title, 'Dev');
  await user.type(domain, 'https://dev.dev{Enter}');
  expect(onAddPreset).toHaveBeenLastCalledWith('Dev', 'https://dev.dev');
  expect(onAddPreset).toHaveBeenCalledTimes(2);

  // Enter in the name goes on with the field that is still empty
  await user.type(title, 'Prod{Enter}');
  expect(onAddPreset).toHaveBeenCalledTimes(2);
  expect(document.activeElement).toBe(domain);
});

it('refuses a preset without a domain and keeps the typed title', async () => {
  const { user, onAddPreset } = setup();
  const title = screen.getByPlaceholderText<HTMLInputElement>('Title (e.g., Production)');
  await user.type(title, 'QA');
  await user.click(button('Add'));
  expect(onAddPreset).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith('Please fill both title and domain');
  expect(title.value).toBe('QA');
});

it('selects a domain and closes, but removing does neither', async () => {
  const { user, onSelect, onClose, onRemovePreset } = setup();
  await user.click(screen.getAllByRole('button', { name: 'Remove' })[1]);
  expect(onRemovePreset).toHaveBeenCalledExactlyOnceWith('2');
  expect(onSelect).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  await user.click(screen.getByText('Production'));
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('https://api.dev');
  expect(onClose).toHaveBeenCalledOnce();
});

it('clears all presets only after a confirmation', async () => {
  const { user, onClearAll } = setup();
  const question = () => screen.queryByRole('dialog', { name: 'Clear all presets?' });
  await user.click(button('Clear All'));
  expect(question()!.textContent).toContain('Saved presets: 2');
  // The safe choice has the focus
  await user.keyboard('{Enter}');
  expect(question()).toBeNull();
  expect(onClearAll).not.toHaveBeenCalled();

  await user.click(button('Clear All'));
  await user.click(within(question()!).getByRole('button', { name: 'Clear All' }));
  expect(onClearAll).toHaveBeenCalledOnce();
  expect(question()).toBeNull();
});

it('exports presets, except when there are none', async () => {
  const { user, onExport, unmount } = setup();
  await user.click(button('Export'));
  expect(onExport).toHaveBeenCalledOnce();
  unmount();
  const empty = setup([]);
  await empty.user.click(button('Export'));
  expect(empty.onExport).not.toHaveBeenCalled();
});

it('imports a file and reports the result', async () => {
  const { user, onImport } = setup();
  const input = fileInput();
  const openPicker = vi.spyOn(input, 'click').mockImplementation(() => {});
  await user.click(button('Import'));
  expect(openPicker).toHaveBeenCalledOnce();

  const file = new File(['{}'], 'p.json', { type: 'application/json' });
  onImport.mockResolvedValueOnce({ success: true, count: 3 });
  await user.upload(input, file);
  expect(onImport).toHaveBeenCalledWith(file);
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith('Imported 3 presets successfully')
  );

  onImport.mockResolvedValueOnce({
    success: false,
    count: 0,
    error: 'common.preset.invalidFormat',
  });
  await user.upload(input, file);
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Invalid file format'));

  onImport.mockResolvedValueOnce({ success: false, count: 0 });
  await user.upload(input, file);
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Failed to import presets'));
});

it('ignores a cancelled file dialog', () => {
  const { onImport } = setup();
  fireEvent.change(fileInput(), { target: { files: [] } });
  expect(onImport).not.toHaveBeenCalled();
});
