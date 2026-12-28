import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { enUS } from '@/i18n';
import { DEFAULT_STATE } from '../constants';
import type { ProcessingState } from '../types';
import { PipelinePanel } from '.';

const t = (key: string) =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], enUS) as string;

const idle: ProcessingState = {
  isProcessing: false,
  progress: 0,
  stage: 'idle',
  message: '',
  error: null,
  canCancel: false,
};
const busy: ProcessingState = {
  ...idle,
  isProcessing: true,
  progress: 42,
  stage: 'processing',
  message: 'Working',
  canCancel: true,
};

function setup(props: Partial<React.ComponentProps<typeof PipelinePanel>> = {}) {
  const handlers = {
    onToggleStep: vi.fn(),
    onResetPipeline: vi.fn(),
    onExport: vi.fn(),
    onCancel: vi.fn(),
    onOpenPresets: vi.fn(),
  };
  render(
    <PipelinePanel
      state={DEFAULT_STATE}
      hasVideo
      processingState={idle}
      t={t}
      {...handlers}
      {...props}
    >
      <p data-step="trim">Trim content</p>
      <p data-step="export">Export content</p>
      <p>Stray content</p>
    </PipelinePanel>
  );
  return { user: userEvent.setup(), ...handlers };
}
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

it('counts the enabled steps, without the export step', () => {
  setup({ state: { ...DEFAULT_STATE, trimEnabled: true, resizeEnabled: true } });
  expect(screen.getByText('2 steps enabled')).toBeTruthy();
  expect(screen.getAllByTitle('Disable')).toHaveLength(2);
  expect(screen.getAllByTitle('Enable')).toHaveLength(2);
});

it('shows each child under its own step and collapses it from the header', async () => {
  const { user } = setup();
  expect(screen.getByText('Export content')).toBeTruthy();
  expect(screen.queryByText('Stray content')).toBeNull();
  await user.click(screen.getByText('Trim'));
  expect(screen.queryByText('Trim content')).toBeNull();
  expect(screen.getByText('Export content')).toBeTruthy();
  await user.click(screen.getByText('Trim'));
  expect(screen.getByText('Trim content')).toBeTruthy();
});

it('toggles a step without collapsing it', async () => {
  const { user, onToggleStep } = setup();
  for (const toggle of screen.getAllByTitle('Enable')) await user.click(toggle);
  expect(onToggleStep.mock.calls).toEqual([['trim'], ['cut'], ['crop'], ['resize']]);
  expect(screen.getByText('Trim content')).toBeTruthy();
});

it('offers export, presets and reset when idle', async () => {
  const { user, onExport, onOpenPresets, onResetPipeline } = setup();
  await user.click(button('Run & Export'));
  await user.click(button('Manage Presets'));
  await user.click(screen.getAllByRole('button')[0]);
  expect(onExport).toHaveBeenCalledTimes(1);
  expect(onOpenPresets).toHaveBeenCalledTimes(1);
  expect(onResetPipeline).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
});

it('cannot export without a video', () => {
  setup({ hasVideo: false });
  expect(button('Run & Export').disabled).toBe(true);
});

it('shows progress and allows only cancelling while processing', async () => {
  const { user, onCancel } = setup({ processingState: busy });
  expect(screen.getByText('Working')).toBeTruthy();
  expect(screen.getByText('42%')).toBeTruthy();
  expect(button('Processing...').disabled).toBe(true);
  expect(button('Manage Presets').disabled).toBe(true);
  await user.click(button('Cancel'));
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it('hides Cancel when the operation cannot be cancelled', () => {
  setup({ processingState: { ...busy, canCancel: false } });
  expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
});

it.each([
  ['MacIntel', '⌘↵', 'Reset pipeline settings (⌘⇧R)'],
  ['Win32', 'Ctrl+Enter', 'Reset pipeline settings (Ctrl+Shift+R)'],
])('names the shortcuts for %s', async (platform, exportKeys, reset) => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
  const { user } = setup();
  await user.hover(button('Run & Export'));
  expect(screen.getByText(exportKeys)).toBeTruthy();
  await user.hover(screen.getAllByRole('button')[0]);
  expect(screen.getByText(reset)).toBeTruthy();
});
