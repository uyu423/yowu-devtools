import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE } from '../constants';
import type { ImagePipelinePreset } from '../hooks/usePipelinePresets';
import { PipelinePresetModal } from './PipelinePresetModal';

const t = (key: string) =>
  ({
    'common.preset.loaded': 'Loaded {name}',
    'common.preset.importSuccess': 'Imported {count}',
  })[key] ?? key.split('.').at(-1)!;

const preset = (
  name: string,
  settings: Partial<ImagePipelinePreset['settings']> = {},
  description?: string
): ImagePipelinePreset => ({
  id: `id-${name}`,
  name,
  description,
  createdAt: new Date(2024, 0, 15, 12).getTime(),
  settings: { ...DEFAULT_STATE, ...settings },
});

function setup(props: Partial<ComponentProps<typeof PipelinePresetModal>> = {}) {
  const handlers = {
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onAddPreset: vi.fn(),
    onRemovePreset: vi.fn(),
    onClearAll: vi.fn(),
    onExport: vi.fn(),
    onImport: vi.fn(),
    getCurrentSettings: () => ({ ...DEFAULT_STATE, resizeWidth: 77 }),
  };
  const view = render(
    <PipelinePresetModal isOpen presets={[]} t={t} {...handlers} {...props} />
  );
  return { ...handlers, ...view, user: userEvent.setup() };
}

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

it('shows nothing while closed', () => {
  setup({ isOpen: false, presets: [preset('a')] });
  expect(screen.queryByText('managePresets')).toBeNull();
  expect(screen.queryByText('a')).toBeNull();
});

describe('saving', () => {
  it('saves the current settings and clears the form', async () => {
    const { user, onAddPreset } = setup();
    const name = screen.getByPlaceholderText<HTMLInputElement>('namePlaceholder');
    const description = screen.getByPlaceholderText<HTMLInputElement>('descriptionPlaceholder');
    await user.type(name, '썸네일');
    await user.type(description, 'small{Enter}');

    expect(onAddPreset).toHaveBeenCalledExactlyOnceWith(
      '썸네일',
      'small',
      expect.objectContaining({ resizeWidth: 77 })
    );
    expect([name.value, description.value]).toEqual(['', '']);
  });

  it('requires a name that is not blank', async () => {
    const { user, onAddPreset } = setup();
    await user.type(screen.getByPlaceholderText('namePlaceholder'), '   ');
    await user.click(screen.getByRole('button', { name: 'savePreset' }));
    expect(onAddPreset).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('nameRequired');
  });
});

describe('the list', () => {
  const full = preset(
    'full',
    { cropEnabled: true, resizeEnabled: true, rotateEnabled: true, exportFormat: 'webp' },
    'everything on'
  );
  const plain = preset('plain');

  it('summarises what each preset does', () => {
    setup({ presets: [full, plain] });
    const card = (name: string) =>
      within(screen.getByText(name).parentElement!.parentElement!);
    for (const label of ['everything on', 'Crop', 'Resize', 'Rotate', 'WEBP']) {
      expect(card('full').getByText(label)).toBeTruthy();
    }
    expect(card('plain').getByText('PNG')).toBeTruthy();
    expect(card('plain').queryByText(/Crop|Resize|Rotate/)).toBeNull();
    expect(card('plain').getByText(/2024/)).toBeTruthy();
  });

  it.each([
    ['its row', () => screen.getByText('plain')],
    ['its load button', () => screen.getAllByTitle('load')[1]],
  ])('loads a preset once from %s and closes', async (_label, target) => {
    const { user, onSelect, onClose } = setup({ presets: [full, plain] });
    await user.click(target());
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(plain);
    expect(onClose).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Loaded plain');
  });

  it('removes a preset without loading it', async () => {
    const { user, onSelect, onRemovePreset } = setup({ presets: [full, plain] });
    await user.click(screen.getAllByTitle('remove')[0]);
    expect(onRemovePreset).toHaveBeenCalledExactlyOnceWith('id-full');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('clears all presets only after a second click within three seconds', () => {
    vi.useFakeTimers();
    const { onClearAll } = setup({ presets: [plain] });
    fireEvent.click(screen.getByRole('button', { name: 'clearAll' }));
    act(() => void vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByRole('button', { name: 'clearAll' }));
    expect(onClearAll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'confirmClear' }));
    expect(onClearAll).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'clearAll' })).toBeTruthy();
  });

  it('offers no export or clearing without presets', () => {
    setup();
    expect(screen.getByText('noPresets')).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'export' }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'clearAll' }).disabled).toBe(
      true
    );
  });
});

describe('files', () => {
  const file = new File(['{}'], 'presets.json', { type: 'application/json' });
  const fileInput = (container: HTMLElement) =>
    container.querySelector<HTMLInputElement>('input[type="file"]')!;

  it('opens the file picker from the import button and exports', async () => {
    const { user, container, onExport } = setup({ presets: [preset('a')] });
    const picker = vi.spyOn(fileInput(container), 'click').mockImplementation(() => {});
    await user.click(screen.getByRole('button', { name: 'import' }));
    expect(picker).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'export' }));
    expect(onExport).toHaveBeenCalledOnce();
  });

  it('announces how many presets were imported', async () => {
    const onImport = vi.fn().mockResolvedValue({ success: true, count: 3 });
    const { user, container } = setup({ onImport });
    await user.upload(fileInput(container), file);
    expect(onImport).toHaveBeenCalledWith(file);
    expect(toast.success).toHaveBeenCalledWith('Imported 3');
  });

  it.each([
    ['common.preset.invalidFormat', 'invalidFormat'],
    [undefined, 'importFailed'],
  ])('reports a failed import (%s)', async (error, message) => {
    const onImport = vi.fn().mockResolvedValue({ success: false, count: 0, error });
    const { user, container } = setup({ onImport });
    await user.upload(fileInput(container), file);
    expect(toast.error).toHaveBeenCalledWith(message);
  });

  it('does nothing when the file picker is cancelled', () => {
    const { container, onImport } = setup();
    fireEvent.change(fileInput(container), { target: { files: [] } });
    expect(onImport).not.toHaveBeenCalled();
  });
});
