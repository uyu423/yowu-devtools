import { fireEvent, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { FileNameFields } from './FileNameFields';
import { StudioLayout } from './StudioLayout';
import { StudioPanel } from './StudioPanel';
import { useStudioShortcuts } from './useStudioShortcuts';

it.each([
  ['MacIntel', '⌘⇧R'],
  ['Win32', 'Ctrl+Shift+R'],
])('shows steps, presets and reset with its shortcut on %s', async (platform, shortcut) => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
  const onReset = vi.fn();
  const onOpenPresets = vi.fn();
  const { user } = renderApp(
    <StudioPanel
      stepCount={2}
      onReset={onReset}
      onOpenPresets={onOpenPresets}
      footer="Export button"
    >
      Steps
    </StudioPanel>
  );
  expect(screen.getByRole('heading', { level: 2, name: 'Pipeline' })).toBeTruthy();
  expect(screen.getByText('Steps on: 2')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Manage Presets' }));
  expect(onOpenPresets).toHaveBeenCalledOnce();
  await user.click(
    screen.getByRole('button', { name: `Reset pipeline settings (${shortcut})` })
  );
  expect(onReset).toHaveBeenCalledOnce();
});

it('has the ad after the preview and before the steps', () => {
  const { container } = renderApp(
    <StudioLayout header="Header" panel="Steps">
      Preview
    </StudioLayout>
  );
  const text = container.textContent!;
  const places = ['Header', 'Preview', 'Report', 'Advertisement', 'Steps'].map((part) =>
    text.indexOf(part)
  );
  expect(places[0]).toBe(0);
  expect(places).toEqual([...places].sort((a, b) => a - b));
  expect(screen.getByRole('link').getAttribute('rel')).toContain('noopener');
});

it('edits the suffix and shows the name of the result', () => {
  const onSuffixChange = vi.fn();
  renderApp(
    <FileNameFields suffix="" onSuffixChange={onSuffixChange} fileName="a_edited.png" />
  );
  const suffix = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'File Name Suffix',
  });
  expect(suffix.placeholder).toBe('_edited');
  fireEvent.change(suffix, { target: { value: '-새' } });
  expect(onSuffixChange).toHaveBeenCalledExactlyOnceWith('-새');
  expect(screen.getByText('a_edited.png')).toBeTruthy();
});

it('runs an action for each shortcut and leaves other keys alone', () => {
  const actions = { onOpen: vi.fn(), onRun: vi.fn(), onReset: vi.fn() };
  function Example() {
    useStudioShortcuts(actions);
    return null;
  }
  renderApp(<Example />);
  const press = (init: KeyboardEventInit) => fireEvent.keyDown(document.body, init);

  expect(press({ key: 'o', ctrlKey: true })).toBe(false);
  expect(actions.onOpen).toHaveBeenCalledOnce();
  expect(press({ key: 'Enter', metaKey: true })).toBe(false);
  expect(actions.onRun).toHaveBeenCalledOnce();
  expect(press({ key: 'R', ctrlKey: true, shiftKey: true })).toBe(false);
  expect(actions.onReset).toHaveBeenCalledOnce();

  // Ctrl+R reloads the page
  expect(press({ key: 'r', ctrlKey: true })).toBe(true);
  expect(press({ key: 'Enter' })).toBe(true);
  expect(press({ key: 'o' })).toBe(true);
  for (const action of Object.values(actions)) expect(action).toHaveBeenCalledOnce();
});
