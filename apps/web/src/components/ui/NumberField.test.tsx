import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { NumberField } from './NumberField';

const LIMITS = 'Enter a whole number from 1 to 20.';

function setup(start = 5) {
  const onChange = vi.fn();
  function Example() {
    const [value, setValue] = useState(start);
    return (
      <>
        <NumberField
          label="Count"
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          min={1}
          max={20}
        />
        <button onClick={() => setValue(start)}>Reset</button>
      </>
    );
  }
  renderApp(<Example />);
  const field = screen.getByLabelText<HTMLInputElement>('Count');
  const type = (value: string) => fireEvent.change(field, { target: { value } });
  return { onChange, field, type };
}

describe('NumberField', () => {
  it('applies a valid number at once', () => {
    const { onChange, field, type } = setup();
    type('20');
    expect(onChange.mock.calls).toEqual([[20]]);
    fireEvent.blur(field);
    expect(field.value).toBe('20');
    expect(field.getAttribute('aria-invalid')).not.toBe('true');
  });

  it.each(['21', '0', '-3', '1.5', '', '1e1'])(
    'keeps "%s" in the field, but not as the value, and names the limits on leaving',
    (text) => {
      const { onChange, field, type } = setup();
      type(text);
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.queryByText(LIMITS)).toBeNull();
      fireEvent.blur(field);
      expect(field.value).toBe(text);
      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(field.getAttribute('aria-describedby')).toContain(
        screen.getByText(LIMITS).closest('[id]')!.id
      );
      // The message goes as soon as the user corrects it
      type('7');
      expect(screen.queryByText(LIMITS)).toBeNull();
      expect(onChange.mock.calls).toEqual([[7]]);
    }
  );

  it('writes the number without leading zeros when the user leaves', () => {
    const { field, type } = setup();
    type('007');
    expect(field.value).toBe('007');
    fireEvent.blur(field);
    expect(field.value).toBe('7');
  });

  it('follows a change from outside, such as a reset', () => {
    const { field, type } = setup();
    type('9');
    fireEvent.click(screen.getByText('Reset'));
    expect(field.value).toBe('5');
  });
});
