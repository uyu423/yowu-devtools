import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useLeaveGuard } from './useLeaveGuard';

const stopWork = vi.fn();

function Page({ isActive }: { isActive: boolean }) {
  const { isAsking, stay } = useLeaveGuard(isActive, stopWork);
  return (
    <>
      {isAsking && <button onClick={stay}>Stay</button>}
      <a href="/json/">
        <span>Other tool</span>
      </a>
      <a href="/video-studio/#help">Same page</a>
      <a href="/json/" target="_blank">
        New tab
      </a>
      <a href="/result.mp4" download="result.mp4">
        Download
      </a>
      <a href="https://example.com/">Other site</a>
      <a>Without address</a>
      <p>Text</p>
    </>
  );
}

const open = (isActive: boolean) => {
  window.history.replaceState(null, '', '/video-studio/');
  // jsdom cannot open pages
  const prevent = (event: Event) => event.preventDefault();
  window.addEventListener('click', prevent, { once: true });
  const view = render(<Page isActive={isActive} />);
  return { ...view, end: () => window.removeEventListener('click', prevent) };
};
const question = () => screen.queryByText('Stay');
const asksToClose = () =>
  !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

it('asks for a link to another page, also inside of it', () => {
  const { end } = open(true);
  fireEvent.click(screen.getByText('Other tool'));
  expect(question()).toBeTruthy();
  fireEvent.click(question()!);
  expect(question()).toBeNull();
  expect(stopWork).not.toHaveBeenCalled();
  end();
});

// The work goes on in this tab, or the browser asks itself
it.each(['Same page', 'New tab', 'Download', 'Other site', 'Without address', 'Text'])(
  'does not ask for "%s"',
  (name) => {
    const { end } = open(true);
    fireEvent.click(screen.getByText(name));
    expect(question()).toBeNull();
    end();
  }
);

it('asks only while work is running', () => {
  const { rerender, unmount, end } = open(false);
  expect(asksToClose()).toBe(false);
  fireEvent.click(screen.getByText('Other tool'));
  expect(question()).toBeNull();
  rerender(<Page isActive />);
  expect(asksToClose()).toBe(true);
  rerender(<Page isActive={false} />);
  expect(asksToClose()).toBe(false);
  rerender(<Page isActive />);
  unmount();
  expect(asksToClose()).toBe(false);
  end();
});
