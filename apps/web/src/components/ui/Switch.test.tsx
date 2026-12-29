import { useState } from 'react';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { Switch } from './Switch';

function Example() {
  const [isOn, setIsOn] = useState(false);
  return (
    <Switch
      label="Replace"
      help="Shows the result"
      checked={isOn}
      onChange={setIsOn}
    />
  );
}
const control = () =>
  screen.getByRole<HTMLButtonElement>('switch', { name: 'Replace' });
const isOn = () => control().getAttribute('aria-checked');

describe('Switch', () => {
  it('is turned on and off by click, label and keyboard', async () => {
    const { user } = renderApp(<Example />);
    expect(isOn()).toBe('false');
    await user.click(control());
    expect(isOn()).toBe('true');
    await user.click(screen.getByText('Replace'));
    expect(isOn()).toBe('false');
    expect(document.activeElement).toBe(control());
    await user.keyboard(' ');
    expect(isOn()).toBe('true');
    await user.keyboard('{Enter}');
    expect(isOn()).toBe('false');
  });

  it('opens its help without being switched', async () => {
    const { user } = renderApp(<Example />);
    await user.click(screen.getByRole('button', { name: /Replace/ }));
    expect(screen.getByText('Shows the result')).toBeTruthy();
    expect(isOn()).toBe('false');
  });

  it('keeps its name when the label is hidden', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <Switch label="Replace" isLabelHidden checked onChange={onChange} />
    );
    expect(screen.getByText('Replace').className).toContain('sr-only');
    await user.click(control());
    expect(onChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('does nothing when disabled', async () => {
    const onChange = vi.fn();
    const { user } = renderApp(
      <Switch label="Replace" checked onChange={onChange} disabled />
    );
    expect(control().disabled).toBe(true);
    await user.click(screen.getByText('Replace'));
    expect(onChange).not.toHaveBeenCalled();
    expect(isOn()).toBe('true');
  });
});
