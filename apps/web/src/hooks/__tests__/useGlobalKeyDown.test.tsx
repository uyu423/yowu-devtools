import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { pressOnceShown } from '@/test/pressOnceShown';
import { useGlobalKeyDown } from '../useGlobalKeyDown';

const onKey = vi.fn<(key: string, count: number) => void>();

function Counter() {
  const [count, setCount] = useState(0);
  useGlobalKeyDown((event) => onKey(event.key, count));
  // Like the end of a request: the update does not belong to the click
  const countLater = () => setTimeout(() => setCount(count + 1));
  return <button onClick={countLater}>Count {count}</button>;
}

beforeEach(() => onKey.mockClear());

it('sees the state on the screen as soon as it is shown', async () => {
  render(<Counter />);
  fireEvent.click(screen.getByRole('button'));
  await pressOnceShown(() => screen.queryByText('Count 1'), { key: 'a' });
  expect(onKey.mock.calls).toEqual([['a', 1]]);
});

it('listens from the first render until the component is removed', () => {
  const { unmount } = render(<Counter />);
  fireEvent.keyDown(document.body, { key: 'b' });
  unmount();
  fireEvent.keyDown(document.body, { key: 'c' });
  expect(onKey.mock.calls).toEqual([['b', 0]]);
});
