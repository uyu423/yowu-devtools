import { screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { PipelineStep } from './PipelineStep';

const t = (key: string) => key;

it('opens with the keyboard and switches the step separately', async () => {
  const onToggleOpen = vi.fn();
  const onToggleEnabled = vi.fn();
  const { user } = renderApp(
    <PipelineStep
      number={2}
      icon="svg"
      title="Crop"
      isEnabled={false}
      onToggleEnabled={onToggleEnabled}
      isOpen={false}
      onToggleOpen={onToggleOpen}
      t={t}
    >
      Settings
    </PipelineStep>
  );
  const step = within(screen.getByRole('group', { name: 'Crop' }));
  expect(step.getByRole('heading', { level: 3, name: /Crop/ })).toBeTruthy();
  expect(screen.queryByText('Settings')).toBeNull();
  await user.tab();
  expect(document.activeElement).toBe(
    step.getByRole('button', { name: /Crop/, expanded: false })
  );
  await user.keyboard('{Enter}');
  expect(onToggleOpen).toHaveBeenCalledOnce();
  expect(onToggleEnabled).not.toHaveBeenCalled();
  await user.tab();
  await user.keyboard(' ');
  expect(onToggleEnabled).toHaveBeenCalledOnce();
  expect(step.getByRole('button', { name: 'common.enable' })).toBeTruthy();
});

it('has no switch if the step is always on', () => {
  renderApp(
    <PipelineStep
      number={5}
      icon="svg"
      title="Export"
      isEnabled
      isOpen
      onToggleOpen={vi.fn()}
      t={t}
    >
      Settings
    </PipelineStep>
  );
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByText('Settings')).toBeTruthy();
});
