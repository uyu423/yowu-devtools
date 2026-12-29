import { fireEvent, screen, within } from '@testing-library/react';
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

const row = (text: string) =>
  screen.getByText(text).closest<HTMLElement>('li')!;
const rowButton = (text: string, name: string) =>
  within(row(text)).getByRole('button', { name });
const menuButton = (text: string) => rowButton(text, 'More actions');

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

  it('selects a request with the mouse and the keyboard', async () => {
    const { user, onSelect } = setup();
    await user.click(screen.getByText('List orders'));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(orders);
    screen.getByRole('button', { name: /\/users/ }).focus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenLastCalledWith(users);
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
    const { user, onToggleFavorite, onSelect } = setup({
      favorites: new Set(['orders']),
    });
    await user.click(rowButton('/users', 'Add to favorites'));
    expect(onToggleFavorite).toHaveBeenCalledExactlyOnceWith('users');
    await user.click(rowButton('List orders', 'Remove from favorites'));
    expect(onToggleFavorite).toHaveBeenLastCalledWith('orders');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('closes from the header button, the backdrop and with Escape', async () => {
    const { user, onToggle } = setup();
    const dialog = screen.getByRole('dialog', { name: 'History (2)' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Hide History' }));
    // The backdrop has no role or text of its own
    await user.click(document.querySelector('.fixed.inset-0')!);
    expect(onToggle).toHaveBeenCalledTimes(2);
    await user.keyboard('{Escape}');
    expect(onToggle).toHaveBeenCalledTimes(3);
  });
});

describe('search', () => {
  const search = () => screen.getByRole('textbox', { name: 'Search history...' });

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
    await user.click(screen.getByRole('button', { name: 'Clear' }));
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
  const question = () => screen.queryByRole('dialog', { name: 'Clear the history?' });
  const clearAll = () => screen.getByRole('button', { name: 'Clear All' });

  it('asks first and names how many requests are deleted', async () => {
    const { user, onClear } = setup({ favorites: new Set(['orders']) });
    await user.click(clearAll());
    expect(onClear).not.toHaveBeenCalled();
    expect(question()!.textContent).toContain('Requests to delete: 1.');
    await user.click(within(question()!).getByRole('button', { name: 'Clear All' }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(question()).toBeNull();
  });

  it('keeps everything after Cancel', async () => {
    const { user, onClear, onToggle } = setup();
    await user.click(clearAll());
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(question()).toBeNull();
    expect(document.activeElement).toBe(clearAll());
    expect(onClear).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('is not offered when there are only favorites', () => {
    setup({ favorites: new Set(['orders', 'users']) });
    expect(screen.queryByRole('button', { name: 'Clear All' })).toBeNull();
  });
});

describe('request menu', () => {
  it('deletes a request', async () => {
    const { user, onDelete, onSelect } = setup();
    await user.click(menuButton('/users'));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledExactlyOnceWith('users');
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    // The row will be gone, but the keyboard stays in the drawer
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  it('closes on a second click and on a click elsewhere', async () => {
    const { user } = setup();
    const isOpen = () => screen.queryByRole('menuitem', { name: 'Delete' }) !== null;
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
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));
    return screen.getByRole<HTMLInputElement>('textbox', { name: 'Request name' });
  };

  it('renames with Enter, starting from the current name', async () => {
    const { user, onRename, onSelect } = setup();
    const input = await startRename(user, 'List orders');
    expect(input.value).toBe('List orders');
    expect(document.activeElement).toBe(input);
    await user.clear(input);
    await user.keyboard('All orders{Enter}');
    expect(onRename).toHaveBeenCalledExactlyOnceWith('orders', 'All orders');
    expect(screen.queryByPlaceholderText('Request name')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  it('leaves keys of an input method alone', async () => {
    const { user, onRename } = setup();
    const input = await startRename(user, '/users');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    expect(onRename).not.toHaveBeenCalled();
    expect(input.isConnected).toBe(true);
  });

  it('renames with the save button', async () => {
    const { user, onRename } = setup();
    const input = await startRename(user, '/users');
    expect(input.value).toBe('');
    await user.type(input, 'Users');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onRename).toHaveBeenCalledExactlyOnceWith('users', 'Users');
  });

  it('discards the new name with Escape or the cancel button', async () => {
    const { user, onRename, onToggle } = setup();
    await startRename(user, '/users');
    await user.keyboard('{Escape}');
    expect(screen.getByText('/users')).toBeTruthy();
    // Escape ended only the renaming
    expect(onToggle).not.toHaveBeenCalled();

    await startRename(user, '/users');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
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
