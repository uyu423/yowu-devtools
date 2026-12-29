import { useState } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { Field } from './Field';
import { Slider } from './Slider';

const slider = () =>
  screen.getByRole<HTMLInputElement>('slider', { name: 'Position' });
/** What the browser does while the thumb is dragged */
const drag = (value: number) =>
  fireEvent.input(slider(), { target: { value: String(value) } });

function setup({ keyStep }: { keyStep?: number } = {}) {
  const onChange = vi.fn();
  const onDrag = vi.fn();
  function Example() {
    const [value, setValue] = useState(20);
    return (
      <Slider
        label="Position"
        min={0}
        max={60}
        keyStep={keyStep}
        value={value}
        formatValue={(seconds) => `${seconds} seconds`}
        onDrag={onDrag}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
    );
  }
  return { ...renderApp(<Example />), onChange, onDrag };
}

describe('Slider', () => {
  it('reports each value while it is dragged, and only the last one as the change', () => {
    const { onChange, onDrag } = setup();
    drag(30);
    drag(40);
    expect(onDrag.mock.calls).toEqual([[30], [40]]);
    expect(onChange).not.toHaveBeenCalled();
    expect(slider().getAttribute('aria-valuetext')).toBe('40 seconds');

    // The browser sends both at the end
    fireEvent.pointerUp(slider());
    fireEvent(slider(), new Event('change', { bubbles: true }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(40);
    expect(slider().value).toBe('40');
  });

  it('also ends a drag when the pointer was released outside', () => {
    const { onChange } = setup();
    drag(35);
    fireEvent(slider(), new Event('change', { bubbles: true }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(35);
  });

  it('changes nothing when it is dragged back', () => {
    const { onChange } = setup();
    drag(30);
    drag(20);
    fireEvent.pointerUp(slider());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('moves with the keys and stays inside the limits', async () => {
    const { user, onChange } = setup({ keyStep: 2 });
    await user.tab();
    expect(document.activeElement).toBe(slider());
    await user.keyboard('{ArrowRight}{ArrowUp}{ArrowLeft}');
    expect(onChange.mock.calls).toEqual([[22], [24], [22]]);
    await user.keyboard('{PageDown}');
    expect(onChange).toHaveBeenLastCalledWith(2);
    await user.keyboard('{ArrowDown}{PageDown}');
    expect(onChange).toHaveBeenLastCalledWith(0);
    await user.keyboard('{End}{PageUp}');
    expect(onChange).toHaveBeenLastCalledWith(60);
    await user.keyboard('{Home}');
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('writes a held key once and leaves other keys alone', () => {
    const { onChange, onDrag } = setup();
    fireEvent.keyDown(slider(), { key: 'ArrowRight' });
    fireEvent.keyDown(slider(), { key: 'ArrowRight' });
    fireEvent.keyDown(slider(), { key: 'ArrowRight' });
    expect(onDrag.mock.calls).toEqual([[21], [22], [23]]);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyUp(slider(), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(23);

    // Alt + Left is "Back" in the browser
    expect(fireEvent.keyDown(slider(), { key: 'ArrowLeft', altKey: true })).toBe(true);
    expect(fireEvent.keyDown(slider(), { key: 'a' })).toBe(true);
    expect(onDrag).toHaveBeenCalledTimes(3);
  });

  it('takes its name from the field around it', () => {
    renderApp(
      <Field label="Quality" hint="From 1 to 100">
        <Slider min={1} max={100} value={85} onChange={vi.fn()} disabled />
      </Field>
    );
    const quality = screen.getByLabelText<HTMLInputElement>('Quality');
    expect(quality.value).toBe('85');
    expect(quality.disabled).toBe(true);
    expect(quality.getAttribute('aria-valuetext')).toBe('85');
  });
});
