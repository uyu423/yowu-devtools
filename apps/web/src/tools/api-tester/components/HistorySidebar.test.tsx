import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { HistoryItem } from '../types';
import { HistorySidebar } from './HistorySidebar';

const NOW = new Date('2026-03-10T12:00:00Z').getTime();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const item = (id: string, overrides: Partial<HistoryItem> = {}): HistoryItem => ({
  id,
  timestamp: NOW,
  request: {
    method: 'GET',
    url: `https://api.test/${id}`,
    headers: [],
    body: { kind: 'none' },
  },
  ...overrides,
});

const users = item('users', {
  response: { status: 200, statusText: 'OK', timingMs: 42 },
});
const orders = item('orders', {
  name: 'List orders',
  request: {
    method: 'POST',
    url: 'https://shop.test/o?page=2',
    headers: [],
    body: { kind: 'none' },
  },
});

function setup(props: Partial<Parameters<typeof HistorySidebar>[0]> = {}) {
  const callbacks = {
    onSelect: vi.fn(),
    onToggleFavorite: vi.fn(),
    onDelete: vi.fn(),
    onClear: vi.fn(),
    onRename: vi.fn(),
    onToggle: vi.fn(),
  };
  const { user } = renderApp(
    <HistorySidebar
      history={[users, orders]}
      favorites={new Set()}
      isOpen
      {...callbacks}
      {...props}
    />
  );
  return { user, ...callbacks };
}

/** The clickable row that contains the given text; rows have no role. */
const row = (text: string) =>
  screen.getByText(text).closest<HTMLElement>('.group')!;
const favoriteButton = (text: string) => within(row(text)).getAllByRole('button')[0];
const menuButton = (text: string) => within(row(text)).getAllByRole('button')[1];

describe('closed sidebar', () => {
  it('shows the number of requests and opens on click', async () => {
    const { user, onToggle } = setup({ isOpen: false });
    expect(screen.queryByText('/users')).toBeNull();
    const button = screen.getByRole('button', { name: /History/ });
    expect(button.textContent).toBe('History2');
    await user.click(button);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('shows no number without requests', () => {
    setup({ isOpen: false, history: [] });
    expect(screen.getByRole('button').textContent).toBe('History');
  });
});

describe('request list', () => {
  it('shows method, status, duration and the name or path', () => {
    setup();
    expect(row('/users').textContent).toContain('GET');
    expect(within(row('/users')).getByText('200')).toBeTruthy();
    expect(within(row('/users')).getByText('42ms')).toBeTruthy();
    expect(row('List orders').textContent).toContain('POST');
    expect(screen.queryByText('/o?page=2')).toBeNull();
  });

  it('shows the query, or the full text of an invalid URL', () => {
    const withUrl = (id: string, url: string) =>
      item(id, { request: { ...users.request, url } });
    setup({
      history: [withUrl('a', 'https://api.test/x?q=1'), withUrl('b', 'api.test/y')],
    });
    expect(screen.getByText('/x?q=1')).toBeTruthy();
    expect(screen.getByText('api.test/y')).toBeTruthy();
  });

  it('shows how long ago each request was sent', () => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW);
    const sent = (id: string, age: number) => item(id, { timestamp: NOW - age });
    setup({
      history: [
        sent('a', MINUTE - 1),
        sent('b', MINUTE),
        sent('c', 3 * HOUR - 1),
        sent('d', 3 * HOUR),
        sent('e', 6 * DAY),
        sent('f', 8 * DAY),
      ],
    });
    expect(row('/a').textContent).toContain('just now');
    expect(row('/b').textContent).toContain('1m ago');
    expect(row('/c').textContent).toContain('2h ago');
    expect(row('/d').textContent).toContain('3h ago');
    expect(row('/e').textContent).toContain('6d ago');
    expect(row('/f').textContent).toContain('2026');
    expect(row('/f').textContent).not.toContain('ago');
  });

  it.each([
    ['/ko-KR/', ['방금 전', '5분 전', '2시간 전', '6일 전', '2026. 3. 2.']],
    ['/es-ES/', ['ahora mismo', 'hace 5 min', 'hace 2 h', 'hace 6 d', '2/3/2026']],
  ])('writes the times of %s in its language', (path, times) => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW);
    const ages = [0, 5 * MINUTE, 2 * HOUR, 6 * DAY, 8 * DAY];
    renderApp(
      <HistorySidebar
        history={ages.map((age, id) => item(`r${id}`, { timestamp: NOW - age }))}
        favorites={new Set()}
        isOpen
        onSelect={vi.fn()}
        onToggleFavorite={vi.fn()}
        onDelete={vi.fn()}
        onClear={vi.fn()}
        onRename={vi.fn()}
        onToggle={vi.fn()}
      />,
      path
    );
    times.forEach((time, id) => expect(row(`/r${id}`).textContent).toContain(time));
  });

  it('selects a request', async () => {
    const { user, onSelect } = setup();
    await user.click(screen.getByText('List orders'));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(orders);
  });

  it('lists favorites first under their own heading', () => {
    setup({ favorites: new Set(['orders']) });
    const text = document.body.textContent!;
    const positions = ['Favorites', 'List orders', 'Recent', '/users'].map((part) =>
      text.indexOf(part)
    );
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('toggles a favorite without selecting the request', async () => {
    const { user, onToggleFavorite, onSelect } = setup();
    await user.click(favoriteButton('/users'));
    expect(onToggleFavorite).toHaveBeenCalledExactlyOnceWith('users');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('closes from the header button and the backdrop', async () => {
    const { user, onToggle } = setup();
    await user.click(screen.getByRole('button', { name: 'Hide History' }));
    // The backdrop has no role or text of its own
    await user.click(document.querySelector('.fixed.inset-0')!);
    expect(onToggle).toHaveBeenCalledTimes(2);
  });
});

describe('search', () => {
  const search = () => screen.getByPlaceholderText('Search history...');

  it.each([
    ['ORDERS', 'List orders', '/users'],
    ['shop.test', 'List orders', '/users'],
    ['get', '/users', 'List orders'],
  ])('finds %s', async (term, found, hidden) => {
    const { user } = setup();
    await user.type(search(), term);
    expect(screen.getByText(found)).toBeTruthy();
    expect(screen.queryByText(hidden)).toBeNull();
  });

  it('says that nothing matches and can be cleared', async () => {
    const { user } = setup();
    await user.type(search(), 'zzz');
    expect(screen.getByText('No matching requests')).toBeTruthy();
    await user.click(within(search().parentElement!).getByRole('button'));
    expect(search()).toHaveProperty('value', '');
    expect(screen.getByText('/users')).toBeTruthy();
  });

  it('says that there are no requests yet', () => {
    setup({ history: [] });
    expect(screen.getByText('No requests yet')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Clear All' })).toBeNull();
  });
});

describe('clear all', () => {
  it('needs a second click', async () => {
    const { user, onClear } = setup();
    const button = screen.getByRole('button', { name: 'Clear All' });
    await user.click(button);
    expect(onClear).not.toHaveBeenCalled();
    expect(button.textContent).toBe('Click again to confirm');
    await user.click(button);
    expect(onClear).toHaveBeenCalledOnce();
    expect(button.textContent).toBe('Clear All');
  });

  it('forgets the first click after three seconds', () => {
    vi.useFakeTimers();
    const { onClear } = setup();
    const button = screen.getByRole('button', { name: 'Clear All' });
    fireEvent.click(button);
    act(() => void vi.advanceTimersByTime(3000));
    expect(button.textContent).toBe('Clear All');
    fireEvent.click(button);
    expect(onClear).not.toHaveBeenCalled();
  });
});

describe('request menu', () => {
  it('deletes a request', async () => {
    const { user, onDelete, onSelect } = setup();
    await user.click(menuButton('/users'));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledExactlyOnceWith('users');
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('closes on a second click and on a click elsewhere', async () => {
    const { user } = setup();
    const isOpen = () => screen.queryByRole('button', { name: 'Delete' }) !== null;
    await user.click(menuButton('/users'));
    expect(isOpen()).toBe(true);
    await user.click(menuButton('/users'));
    expect(isOpen()).toBe(false);
    await user.click(menuButton('/users'));
    await user.click(document.body);
    expect(isOpen()).toBe(false);
  });

  const startRename = async (
    user: ReturnType<typeof setup>['user'],
    text: string
  ) => {
    await user.click(menuButton(text));
    await user.click(screen.getByRole('button', { name: 'Rename' }));
    return screen.getByPlaceholderText('Request name');
  };

  it('renames with Enter, starting from the current name', async () => {
    const { user, onRename, onSelect } = setup();
    const input = await startRename(user, 'List orders');
    expect(input).toHaveProperty('value', 'List orders');
    await user.click(input);
    fireEvent.change(input, { target: { value: 'All orders' } });
    fireEvent.keyDown(screen.getByPlaceholderText('Request name'), { key: 'Enter' });
    expect(onRename).toHaveBeenCalledExactlyOnceWith('orders', 'All orders');
    expect(screen.queryByPlaceholderText('Request name')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('renames with the confirm button', async () => {
    const { user, onRename } = setup();
    const input = await startRename(user, '/users');
    expect(input).toHaveProperty('value', '');
    fireEvent.change(input, { target: { value: 'Users' } });
    const editRow = screen.getByPlaceholderText('Request name').parentElement!;
    await user.click(within(editRow).getAllByRole('button')[0]);
    expect(onRename).toHaveBeenCalledExactlyOnceWith('users', 'Users');
  });

  it('discards the new name with Escape or the cancel button', async () => {
    const { user, onRename } = setup();
    fireEvent.keyDown(await startRename(user, '/users'), { key: 'Escape' });
    expect(screen.getByText('/users')).toBeTruthy();

    const input = await startRename(user, '/users');
    await user.click(within(input.parentElement!).getAllByRole('button')[1]);
    expect(screen.getByText('/users')).toBeTruthy();
    expect(onRename).not.toHaveBeenCalled();
  });
});

describe('zero values', () => {
  it('shows a duration of 0 ms and leaves out a missing status', () => {
    const response = { status: 0, timingMs: 0 };
    setup({ history: [item('fast', { timestamp: Date.now(), response })] });
    expect(row('/fast').textContent).toBe('GET/fast0msjust now');
  });
});
