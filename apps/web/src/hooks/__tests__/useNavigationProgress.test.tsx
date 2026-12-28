import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useNavigationProgress } from '../useNavigationProgress';

const LINKS: [string, Record<string, string | undefined>][] = [
  ['tool', { href: '/json/' }],
  ['relative', { href: 'json/' }],
  ['same page', { href: '/?x=1#top' }],
  ['external', { href: 'https://a.test/' }],
  ['mail', { href: 'mailto:a@a.test' }],
  ['phone', { href: 'tel:1' }],
  ['fragment', { href: '#top' }],
  ['new tab', { href: '/json/', target: '_blank' }],
  ['no address', {}],
  ['named download', { href: '/files/a.txt', download: 'a.txt' }],
  ['generated file', { href: 'blob:http://localhost:3000/1' }],
  ['inline file', { href: 'data:text/plain,a' }],
];

let progress: ReturnType<typeof useNavigationProgress>;
let navigate: ReturnType<typeof useNavigate>;

function Page() {
  // eslint-disable-next-line react-hooks/globals
  progress = useNavigationProgress();
  // eslint-disable-next-line react-hooks/globals
  navigate = useNavigate();
  return (
    // The clicks must not leave the page: tests decide when the route changes
    <div onClick={(event) => event.preventDefault()}>
      {LINKS.map(([name, props]) => (
        <a key={name} {...props}>
          <span>{name}</span>
        </a>
      ))}
      <button>button</button>
      <a href="/json/">
        <button>favorite</button>
      </a>
    </div>
  );
}

const IDLE = { state: 'idle', wasShown: false };
const click = (name: string, init?: MouseEventInit) =>
  fireEvent.click(screen.getByText(name), init);
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const arrive = (path: string) => {
  act(() => void navigate(path));
  wait(16);
};

describe('useNavigationProgress', () => {
  let unmount: () => void;

  beforeEach(() => {
    vi.useFakeTimers();
    ({ unmount } = render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>
    ));
  });

  it.each(['tool', 'relative'])('starts when a %s link is clicked', (name) => {
    expect(progress).toEqual(IDLE);
    click(name);
    expect(progress).toEqual({ state: 'loading', wasShown: false });
  });

  it.each([
    'same page',
    'external',
    'mail',
    'phone',
    'fragment',
    'new tab',
    'no address',
    'button',
    'named download',
    'generated file',
    'inline file',
    'favorite',
  ])('ignores a click on: %s', (name) => {
    click(name);
    expect(progress).toEqual(IDLE);
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'])(
    'ignores a click with %s, which opens elsewhere',
    (key) => {
      click('tool', { [key]: true });
      expect(progress).toEqual(IDLE);
    }
  );

  it('skips the animation when the page appears quickly', () => {
    click('tool');
    wait(100);
    arrive('/json/');
    expect(progress).toEqual(IDLE);
  });

  it('plays the end of the animation after a slow navigation', () => {
    click('tool');
    wait(300);
    click('tool');
    arrive('/json/');
    expect(progress).toEqual({ state: 'completing', wasShown: true });
    wait(500);
    expect(progress).toEqual(IDLE);
  });

  it('starts over when a link is clicked during the end animation', () => {
    click('tool');
    wait(300);
    arrive('/json/');
    click('tool');
    expect(progress).toEqual({ state: 'loading', wasShown: false });
    wait(1000);
    expect(progress.state).toBe('loading');
  });

  it('stays idle when the route changes without a click', () => {
    arrive('/json/');
    expect(progress).toEqual(IDLE);
  });

  it('stops listening and leaves no timer after unmount', () => {
    click('tool');
    wait(300);
    arrive('/json/');
    const removed = vi.spyOn(document, 'removeEventListener');
    unmount();
    expect(removed).toHaveBeenCalledWith('click', expect.any(Function), true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
