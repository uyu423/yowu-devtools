import { useState } from 'react';
import { screen } from '@testing-library/react';
import { Crop } from 'lucide-react';
import { expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { PipelineStep } from './PipelineStep';

function setup(isInitiallyOn = false) {
  const onToggle = vi.fn();
  function Example() {
    const [isOn, setIsOn] = useState(isInitiallyOn);
    return (
      <PipelineStep
        number={2}
        icon={Crop}
        title="Crop"
        isEnabled={isOn}
        onToggle={(next) => {
          setIsOn(next);
          onToggle(next);
        }}
      >
        <button>Setting</button>
      </PipelineStep>
    );
  }
  return { ...renderApp(<Example />), onToggle };
}
const header = () => screen.getByRole('button', { name: /Crop/ });
const toggle = () => screen.getByRole('switch', { name: 'Crop' });
const setting = () =>
  screen.queryByRole<HTMLButtonElement>('button', { name: 'Setting' });

it('is closed while it is off, and opens when it is switched on', async () => {
  const { user, onToggle } = setup();
  expect(screen.getByRole('heading', { level: 3, name: /Crop/ })).toBeTruthy();
  expect(header().getAttribute('aria-expanded')).toBe('false');
  expect(setting()).toBeNull();
  await user.click(toggle());
  expect(onToggle).toHaveBeenLastCalledWith(true);
  expect(setting()!.matches(':disabled')).toBe(false);
  await user.click(toggle());
  expect(onToggle).toHaveBeenLastCalledWith(false);
  expect(setting()).toBeNull();
});

it('shows the settings of a step that is off, but does not let them change', async () => {
  const { user, onToggle } = setup();
  await user.click(header());
  expect(setting()!.matches(':disabled')).toBe(true);
  expect(onToggle).not.toHaveBeenCalled();
  await user.click(toggle());
  expect(setting()!.matches(':disabled')).toBe(false);
});

it('opens, closes and switches with the keyboard', async () => {
  const { user, onToggle } = setup(true);
  await user.tab();
  expect(document.activeElement).toBe(header());
  await user.keyboard('{Enter}');
  expect(setting()).toBeNull();
  expect(onToggle).not.toHaveBeenCalled();
  await user.tab();
  await user.keyboard(' ');
  expect(onToggle).toHaveBeenCalledExactlyOnceWith(false);
});

it('has no switch if the step is always on', () => {
  renderApp(
    <PipelineStep number={5} icon={Crop} title="Export">
      Settings
    </PipelineStep>
  );
  expect(screen.queryByRole('switch')).toBeNull();
  expect(screen.getByText('Settings')).toBeTruthy();
});
