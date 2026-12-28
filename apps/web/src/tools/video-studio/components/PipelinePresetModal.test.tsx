import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enUS } from '@/i18n';
import type { VideoPipelinePreset } from '../hooks/usePipelinePresets';
import { PipelinePresetModal } from '.';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const t = (key: string) =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], enUS) as string;

const settings: VideoPipelinePreset['settings'] = {
  trimEnabled: false,
  cutEnabled: false,
  cropEnabled: false,
  resizeEnabled: false,
  resizeWidth: 1280,
  resizeHeight: 720,
  resizeLockAspect: true,
  resizeMode: 'contain',
  exportFormat: 'mp4',
  qualityPreset: 'fast',
  exportSuffix: '',
};
const plain: VideoPipelinePreset = {
  id: 'p1',
  name: 'Plain',
  createdAt: new Date(2026, 0, 15).getTime(),
  settings,
};
const full: VideoPipelinePreset = {
  id: 'p2',
  name: 'Full',
  description: 'Everything on',
  createdAt: new Date(2026, 1, 20).getTime(),
  settings: {
    ...settings,
    trimEnabled: true,
    cutEnabled: true,
    cropEnabled: true,
    resizeEnabled: true,
    exportFormat: 'webm',
  },
};

function setup(presets: VideoPipelinePreset[] = [plain, full], isOpen = true) {
  const handlers = {
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onAddPreset: vi.fn(),
    onRemovePreset: vi.fn(),
    onClearAll: vi.fn(),
    onExport: vi.fn(),
    onImport: vi.fn(),
    getCurrentSettings: () => settings,
  };
  const view = render(
    <PipelinePresetModal isOpen={isOpen} presets={presets} t={t} {...handlers} />
  );
  return { user: userEvent.setup(), ...handlers, ...view };
}
const row = (name: string) =>
  within(screen.getByText(name).closest<HTMLElement>('.cursor-pointer')!);

beforeEach(() => void vi.clearAllMocks());

it('renders nothing while closed', () => {
  expect(setup([plain], false).container.childElementCount).toBe(0);
});

it('explains an empty list and disables export and clear', () => {
  setup([]);
  expect(screen.getByText(/No presets saved yet/)).toBeTruthy();
  expect(screen.getByText('Saved Presets (0)')).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Export' }).disabled).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Clear All' }).disabled).toBe(true);
});

it('lists each preset with its date, format and enabled steps', () => {
  setup();
  const steps = ['Trim', 'Cut', 'Crop', 'Resize'];
  expect(row('Plain').getByText(/2026/).textContent).toContain('15');
  expect(row('Plain').getByText('MP4')).toBeTruthy();
  for (const step of steps) {
    expect(row('Plain').queryByText(step)).toBeNull();
    expect(row('Full').getByText(step)).toBeTruthy();
  }
  expect(row('Full').getByText('WEBM')).toBeTruthy();
  expect(row('Full').getByText('Everything on')).toBeTruthy();
});

describe('saving', () => {
  it('requires a name', async () => {
    const { user, onAddPreset } = setup();
    await user.type(screen.getByPlaceholderText(/Preset name/), '   ');
    await user.click(screen.getByRole('button', { name: 'Save Preset' }));
    expect(onAddPreset).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Preset name is required');
  });

  it('saves the current settings with Enter and clears the form', async () => {
    const { user, onAddPreset } = setup();
    const name = screen.getByPlaceholderText<HTMLInputElement>(/Preset name/);
    const description = screen.getByPlaceholderText<HTMLInputElement>(/Description/);
    await user.type(name, 'Reels');
    await user.type(description, 'Vertical{Enter}');
    expect(onAddPreset.mock.calls).toEqual([['Reels', 'Vertical', settings]]);
    expect([name.value, description.value]).toEqual(['', '']);
    expect(toast.success).toHaveBeenCalledWith('Preset saved successfully');
  });
});

it('loads a preset from its row or its button, and closes', async () => {
  const { user, onSelect, onClose } = setup();
  await user.click(screen.getByText('Full'));
  await user.click(row('Plain').getByTitle('Load'));
  expect(onSelect.mock.calls).toEqual([[full], [plain]]);
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(toast.success).toHaveBeenLastCalledWith('Loaded preset: Plain');
});

it('removes a preset without loading it', async () => {
  const { user, onRemovePreset, onSelect } = setup();
  await user.click(row('Full').getByTitle('Remove'));
  expect(onRemovePreset.mock.calls).toEqual([['p2']]);
  expect(onSelect).not.toHaveBeenCalled();
});

it('closes from the icon and the backdrop', async () => {
  const { user, onClose, container } = setup();
  await user.click(screen.getAllByRole('button', { name: '' })[0]);
  await user.click(container.querySelector('.absolute.inset-0')!);
  expect(onClose).toHaveBeenCalledTimes(2);
});

describe('clearing all presets', () => {
  it('needs a second click', async () => {
    const { user, onClearAll } = setup();
    await user.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(onClearAll).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Click again to confirm' }));
    expect(onClearAll).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Clear All' })).toBeTruthy();
  });

  it('forgets the first click after three seconds', () => {
    vi.useFakeTimers();
    const { onClearAll } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    act(() => void vi.advanceTimersByTime(2999));
    expect(screen.getByText('Click again to confirm')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getByRole('button', { name: 'Clear All' })).toBeTruthy();
    expect(onClearAll).not.toHaveBeenCalled();
  });
});

describe('export and import', () => {
  const file = new File(['{}'], 'presets.json', { type: 'application/json' });
  const fileInput = (container: HTMLElement) =>
    container.querySelector<HTMLInputElement>('input[type=file]')!;

  it('exports on request and opens the file picker for import', async () => {
    const { user, onExport, container } = setup();
    const picker = vi.spyOn(fileInput(container), 'click');
    await user.click(screen.getByTitle('Export all presets to file'));
    await user.click(screen.getByTitle('Import presets from file'));
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(picker).toHaveBeenCalledTimes(1);
  });

  it('reports how many presets were imported and accepts the same file again', async () => {
    const { user, onImport, container } = setup();
    onImport.mockResolvedValue({ success: true, count: 3 });
    await user.upload(fileInput(container), file);
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Imported 3 presets successfully')
    );
    expect(onImport).toHaveBeenCalledWith(file);
    expect(fileInput(container).files).toHaveLength(0);
  });

  it.each([
    ['common.preset.invalidFormat', 'Invalid file format'],
    ['common.preset.invalidJson', 'Failed to parse JSON'],
    ['common.fileReadFailed', 'Failed to read file'],
    [undefined, 'Failed to import presets'],
  ])('shows why an import failed (%s)', async (error, message) => {
    const { user, onImport, container } = setup();
    onImport.mockResolvedValue({ success: false, count: 0, error });
    await user.upload(fileInput(container), file);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('does nothing when the file picker is dismissed', () => {
    const { onImport, container } = setup();
    fireEvent.change(fileInput(container), { target: { files: [] } });
    expect(onImport).not.toHaveBeenCalled();
  });
});
