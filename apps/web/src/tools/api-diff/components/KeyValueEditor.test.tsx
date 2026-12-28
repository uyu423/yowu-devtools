import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { KeyValuePair } from '../types';
import { KeyValueEditor } from '.';

const originalScrollTo = Element.prototype.scrollTo;
afterEach(() => {
  Element.prototype.scrollTo = originalScrollTo;
});

function setup(initial: KeyValuePair[]) {
  const onChange = vi.fn<(items: KeyValuePair[]) => void>();
  function Host() {
    const [items, setItems] = useState(initial);
    const change = (next: KeyValuePair[]) => {
      onChange(next);
      setItems(next);
    };
    return <KeyValueEditor items={items} onChange={change} />;
  }
  const scrollTo = vi.fn();
  Element.prototype.scrollTo = scrollTo;
  const view = render(<Host />);
  const pairs = () => onChange.mock.lastCall![0].map((item) => [item.key, item.value]);
  return { user: userEvent.setup(), pairs, scrollTo, ...view };
}
const rows = (count: number): KeyValuePair[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${i}`, key: `k${i}`, value: `v${i}` }));

it('edits the key and value of one row only', async () => {
  const { user, pairs } = setup(rows(2));
  await user.type(screen.getAllByPlaceholderText('Key')[1], '!');
  await user.type(screen.getAllByPlaceholderText('Value')[0], '?');
  expect(pairs()).toEqual([
    ['k0', 'v0?'],
    ['k1!', 'v1'],
  ]);
});

it('adds an empty row and scrolls to it', async () => {
  const { user, pairs, scrollTo } = setup(rows(1));
  await user.click(screen.getByRole('button', { name: 'Add' }));
  expect(pairs()).toEqual([
    ['k0', 'v0'],
    ['', ''],
  ]);
  await waitFor(() => expect(scrollTo).toHaveBeenCalledOnce());
});

it('removes a row but always leaves an empty one', async () => {
  const { user, pairs } = setup(rows(2));
  await user.click(screen.getAllByTitle('Remove')[0]);
  expect(pairs()).toEqual([['k1', 'v1']]);
  await user.click(screen.getByTitle('Remove'));
  expect(pairs()).toEqual([['', '']]);
});

it('hints at hidden rows above and below while scrolling a long list', async () => {
  const { container } = setup(rows(6));
  const list = screen.getAllByPlaceholderText('Key')[0].parentElement!.parentElement!;
  Object.defineProperties(list, {
    scrollHeight: { value: 400 },
    clientHeight: { value: 200 },
  });
  const hints = () => ({
    top: container.querySelector('.bg-gradient-to-b') !== null,
    bottom: container.querySelector('.bg-gradient-to-t') !== null,
  });
  fireEvent.scroll(list);
  expect(hints()).toEqual({ top: false, bottom: true });
  list.scrollTop = 100;
  fireEvent.scroll(list);
  expect(hints()).toEqual({ top: true, bottom: true });
  list.scrollTop = 200;
  fireEvent.scroll(list);
  expect(hints()).toEqual({ top: true, bottom: false });
});
