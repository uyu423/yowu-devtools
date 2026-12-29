import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PresetImportResult } from '@/hooks/createPresetStore';
import { renderApp } from '@/test/renderApp';
import type { PipelinePreset } from './pipelinePreset';
import { PipelinePresetDialog } from './PipelinePresetDialog';

vi.mock('sonner', async (importOriginal) => ({
  ...(await importOriginal<typeof import('sonner')>()),
  toast: { success: vi.fn(), error: vi.fn() },
}));

interface Settings {
  steps: string[];
  exportFormat: string;
}
const current: Settings = { steps: ['Now'], exportFormat: 'png' };
const plain: PipelinePreset<Settings> = {
  id: 'p1',
  name: 'Plain',
  createdAt: new Date(2026, 0, 15).getTime(),
  settings: { steps: [], exportFormat: 'mp4' },
};
const full: PipelinePreset<Settings> = {
  id: 'p2',
  name: 'Full',
  description: 'Everything on',
  createdAt: new Date(2026, 1, 20).getTime(),
  settings: { steps: ['Trim', 'Crop'], exportFormat: 'webm' },
};

function setup(presets = [plain, full], isOpen = true) {
  const handlers = {
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onAddPreset: vi.fn(),
    onRemovePreset: vi.fn(),
    onClearAll: vi.fn(),
    onExport: vi.fn(),
    onImport: vi.fn<(file: File) => Promise<PresetImportResult>>(),
  };
  const view = renderApp(
    <PipelinePresetDialog
      isOpen={isOpen}
      presets={presets}
      settings={current}
      getSteps={({ steps }) => steps}
      {...handlers}
    />
  );
  return { ...handlers, ...view };
}
const row = (name: string) =>
  within(screen.getByText(name).closest<HTMLElement>('li')!);
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });

beforeEach(() => void vi.clearAllMocks());

it('renders nothing while closed', () => {
  setup([plain], false);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByText('Plain')).toBeNull();
});

it('explains an empty list and disables export and clear', () => {
  setup([]);
  expect(screen.getByText(/No presets saved yet/)).toBeTruthy();
  expect(screen.getByText('Saved Presets (0)')).toBeTruthy();
  expect(button('Export').disabled).toBe(true);
  expect(button('Clear All').disabled).toBe(true);
});

it('lists each preset with its date, format and enabled steps', () => {
  setup();
  expect(row('Plain').getByText(/2026/).textContent).toContain('15');
  expect(row('Plain').getByText('MP4')).toBeTruthy();
  for (const step of ['Trim', 'Crop']) {
    expect(row('Plain').queryByText(step)).toBeNull();
    expect(row('Full').getByText(step)).toBeTruthy();
  }
  expect(row('Full').getByText('WEBM')).toBeTruthy();
  expect(row('Full').getByText('Everything on')).toBeTruthy();
});

describe('saving', () => {
  it('requires a name that is not blank', async () => {
    const { user, onAddPreset } = setup();
    await user.type(screen.getByPlaceholderText(/Preset name/), '   ');
    await user.click(button('Save Preset'));
    expect(onAddPreset).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Preset name is required');
  });

  it('saves the current settings with Enter and clears the form', async () => {
    const { user, onAddPreset } = setup();
    const name = screen.getByPlaceholderText<HTMLInputElement>(/Preset name/);
    const description =
      screen.getByPlaceholderText<HTMLInputElement>(/Description/);
    await user.type(name, '썸네일');
    await user.type(description, 'Vertical{Enter}');
    expect(onAddPreset.mock.calls).toEqual([['썸네일', 'Vertical', current]]);
    expect([name.value, description.value]).toEqual(['', '']);
    expect(toast.success).toHaveBeenCalledWith('Preset saved successfully');
  });
});

it('loads a preset from its row and closes', async () => {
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

it('closes from the icon, the backdrop and with Escape', async () => {
  const { user, onClose } = setup();
  await user.click(button('Close'));
  await user.click(document.querySelector('.fixed.inset-0')!);
  expect(onClose).toHaveBeenCalledTimes(2);
  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(3);
});

describe('clearing all presets', () => {
  const question = () =>
    screen.queryByRole('dialog', { name: 'Clear all presets?' });

  it('asks first', async () => {
    const { user, onClearAll } = setup();
    await user.click(button('Clear All'));
    expect(onClearAll).not.toHaveBeenCalled();
    expect(question()!.textContent).toContain('Saved presets: 2');
    await user.click(
      within(question()!).getByRole('button', { name: 'Clear All' })
    );
    expect(onClearAll).toHaveBeenCalledTimes(1);
    expect(question()).toBeNull();
  });

  it.each([
    ['Escape', (user: ReturnType<typeof setup>['user']) => user.keyboard('{Escape}')],
    ['Cancel', (user: ReturnType<typeof setup>['user']) => user.click(button('Cancel'))],
  ])('keeps the presets and the dialog after %s', async (_name, dismiss) => {
    const { user, onClearAll, onClose } = setup();
    await user.click(button('Clear All'));
    await dismiss(user);
    expect(question()).toBeNull();
    expect(document.activeElement).toBe(button('Clear All'));
    expect(onClearAll).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('export and import', () => {
  const file = new File(['{}'], 'presets.json', { type: 'application/json' });
  const fileInput = () =>
    document.querySelector<HTMLInputElement>('input[type=file]')!;

  it('exports on request and opens the file picker for import', async () => {
    const { user, onExport } = setup();
    const picker = vi.spyOn(fileInput(), 'click').mockImplementation(() => {});
    await user.click(screen.getByTitle('Export all presets to file'));
    await user.click(screen.getByTitle('Import presets from file'));
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(picker).toHaveBeenCalledTimes(1);
  });

  it('reports how many presets were imported and accepts the same file again', async () => {
    const { user, onImport } = setup();
    onImport.mockResolvedValue({ success: true, count: 3 });
    await user.upload(fileInput(), file);
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Imported 3 presets successfully')
    );
    expect(onImport).toHaveBeenCalledWith(file);
    expect(fileInput().files).toHaveLength(0);
  });

  it.each([
    ['common.preset.invalidFormat', 'Invalid file format'],
    ['common.preset.invalidJson', 'Failed to parse JSON'],
    ['common.fileReadFailed', 'Failed to read file'],
    [undefined, 'Failed to import presets'],
  ])('shows why an import failed (%s)', async (error, message) => {
    const { user, onImport } = setup();
    onImport.mockResolvedValue({ success: false, count: 0, error });
    await user.upload(fileInput(), file);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('does nothing when the file picker is dismissed', () => {
    const { onImport } = setup();
    fireEvent.change(fileInput(), { target: { files: [] } });
    expect(onImport).not.toHaveBeenCalled();
  });
});
