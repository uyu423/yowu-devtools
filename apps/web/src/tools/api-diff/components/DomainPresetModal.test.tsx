import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { DomainPresetModal } from '.';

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
    onImport: vi.fn<(file: File) => Promise<{ success: boolean; count: number; error?: string }>>(),
  };
  const view = renderApp(<DomainPresetModal isOpen presets={list} targetSide="B" {...on} />);
  return { ...view, ...on };
}

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

it('adds a preset with the button and with Enter, then empties the form', async () => {
  const { user, onAddPreset } = setup([]);
  expect(screen.getByRole('heading').textContent).toBe('Domain Presets - Domain B');
  expect(screen.getByText('No presets saved yet')).toBeTruthy();
  const title = screen.getByPlaceholderText<HTMLInputElement>('Title (e.g., Production)');
  const domain = screen.getByPlaceholderText<HTMLInputElement>('https://api.example.com');
  await user.type(title, 'QA');
  await user.type(domain, 'https://qa.dev');
  await user.click(screen.getByTitle('Add'));
  expect(onAddPreset).toHaveBeenLastCalledWith('QA', 'https://qa.dev');
  expect([title.value, domain.value]).toEqual(['', '']);
  await user.type(title, 'Dev');
  await user.type(domain, 'https://dev.dev{Enter}');
  expect(onAddPreset).toHaveBeenLastCalledWith('Dev', 'https://dev.dev');
  expect(onAddPreset).toHaveBeenCalledTimes(2);
});

it('refuses a preset without a domain and keeps the typed title', async () => {
  const { user, onAddPreset } = setup();
  const title = screen.getByPlaceholderText<HTMLInputElement>('Title (e.g., Production)');
  await user.type(title, 'QA');
  await user.click(screen.getByTitle('Add'));
  expect(onAddPreset).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith('Please fill both title and domain');
  expect(title.value).toBe('QA');
});

it('selects a domain and closes, but removing does neither', async () => {
  const { user, onSelect, onClose, onRemovePreset } = setup();
  await user.click(screen.getAllByTitle('Remove')[1]);
  expect(onRemovePreset).toHaveBeenCalledExactlyOnceWith('2');
  expect(onSelect).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  await user.click(screen.getByText('Production'));
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('https://api.dev');
  expect(onClose).toHaveBeenCalledOnce();
});

it('clears all presets only on a second click within three seconds', () => {
  vi.useFakeTimers();
  const { onClearAll } = setup();
  fireEvent.click(screen.getByText('Clear All'));
  act(() => void vi.advanceTimersByTime(3000));
  fireEvent.click(screen.getByText('Clear All'));
  expect(onClearAll).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Click again to confirm'));
  expect(onClearAll).toHaveBeenCalledOnce();
});

it('exports presets, except when there are none', async () => {
  const { user, onExport, unmount } = setup();
  await user.click(screen.getByTitle('Export'));
  expect(onExport).toHaveBeenCalledOnce();
  unmount();
  const empty = setup([]);
  await empty.user.click(screen.getByTitle('Export'));
  expect(empty.onExport).not.toHaveBeenCalled();
});

it('imports a file and reports the result', async () => {
  const { user, onImport, container } = setup();
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const openPicker = vi.spyOn(input, 'click').mockImplementation(() => {});
  await user.click(screen.getByTitle('Import'));
  expect(openPicker).toHaveBeenCalledOnce();

  const file = new File(['{}'], 'p.json', { type: 'application/json' });
  onImport.mockResolvedValueOnce({ success: true, count: 3 });
  await user.upload(input, file);
  expect(onImport).toHaveBeenCalledWith(file);
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Imported 3 presets'));

  onImport.mockResolvedValueOnce({ success: false, count: 0, error: 'Invalid file format' });
  await user.upload(input, file);
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Invalid file format'));

  onImport.mockResolvedValueOnce({ success: false, count: 0 });
  await user.upload(input, file);
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Failed to import presets'));
});

it('ignores a cancelled file dialog', () => {
  const { onImport, container } = setup();
  fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [] } });
  expect(onImport).not.toHaveBeenCalled();
});
