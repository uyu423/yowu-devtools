import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Input, Textarea } from './Input';

function Controlled(props: { trimsPaste?: boolean }) {
  const [value, setValue] = useState('');
  return (
    <Input
      aria-label="Address"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    />
  );
}

const field = () => screen.getByRole<HTMLInputElement>('textbox');

const attributes = (element: Element) =>
  ['autocomplete', 'spellcheck', 'autocapitalize', 'autocorrect'].map((name) =>
    element.getAttribute(name)
  );

describe('Input', () => {
  it('lets the browser fill in nothing', () => {
    render(<Input aria-label="Name" />);
    expect(attributes(field())).toEqual(['off', null, null, null]);
  });

  it.each([
    ['input', <Input key="input" isCode aria-label="Code" />, 'off'],
    ['text area', <Textarea key="area" isCode aria-label="Code" />, null],
  ])('keeps the keyboard from changing code in an %s', (_, element, filled) => {
    render(element);
    expect(attributes(field())).toEqual([filled, 'false', 'none', 'off']);
  });

  it('removes the spaces around a pasted value', async () => {
    const user = userEvent.setup();
    render(<Controlled trimsPaste />);
    await user.click(field());
    await user.paste('  https://a.dev/x  ');
    expect(field().value).toBe('https://a.dev/x');
  });

  it('keeps typed spaces, and pasted ones without trimsPaste', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Controlled trimsPaste />);
    await user.type(field(), 'a b ');
    expect(field().value).toBe('a b ');
    unmount();

    render(<Controlled />);
    await user.click(field());
    await user.paste(' secret ');
    expect(field().value).toBe(' secret ');
  });
});
