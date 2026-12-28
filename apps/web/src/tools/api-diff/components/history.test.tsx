import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { HistoryItem } from '../types';
import { HistoryDropdown, HistorySidebar } from '.';

const NOW = new Date('2026-03-10T12:00:00Z').getTime();
const MINUTE = 60_000;
const item = (id: string, name: string, age = 0): HistoryItem => ({
  id,
  name,
  ts: NOW - age,
  share: id,
});
const items = [item('1', 'GET /users'), item('2', 'POST /orders?x=1')];

function handlers() {
  return { onSelect: vi.fn(), onDelete: vi.fn(), onClearAll: vi.fn(), onToggle: vi.fn() };
}

describe('HistorySidebar', () => {
  it('shows a toggle with the item count while closed', async () => {
    const on = handlers();
    const { user } = renderApp(<HistorySidebar items={items} isOpen={false} {...on} />);
    const toggle = screen.getByTitle('Show history');
    expect(toggle.textContent).toBe('History2');
    expect(screen.queryByText('/users')).toBeNull();
    await user.click(toggle);
    expect(on.onToggle).toHaveBeenCalledOnce();
  });

  it('selects a request, and deletes one without selecting it', async () => {
    const on = handlers();
    const { user } = renderApp(<HistorySidebar items={items} isOpen {...on} />);
    await user.click(screen.getByText('/orders?x=1'));
    expect(on.onSelect).toHaveBeenCalledExactlyOnceWith(items[1]);
    const row = screen.getByText('/users').closest('.group')!;
    await user.click(row.querySelector('button')!);
    expect(on.onDelete).toHaveBeenCalledExactlyOnceWith('1');
    expect(on.onSelect).toHaveBeenCalledOnce();
  });

  it('filters by method or path without regard to case', async () => {
    const { user } = renderApp(<HistorySidebar items={items} isOpen {...handlers()} />);
    const search = screen.getByPlaceholderText('Search history...');
    await user.type(search, 'post');
    expect(screen.getByText('/orders?x=1')).toBeTruthy();
    expect(screen.queryByText('/users')).toBeNull();
    await user.type(search, 'zzz');
    expect(screen.getByText('No matching history')).toBeTruthy();
    await user.click(search.parentElement!.querySelector('button')!);
    expect(screen.getByText('/users')).toBeTruthy();
    expect(screen.getByText('/orders?x=1')).toBeTruthy();
  });

  it('shows how long ago each request ran', () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    const old = item('6', 'GET /old', 7 * 24 * 60 * MINUTE);
    renderApp(
      <HistorySidebar
        isOpen
        {...handlers()}
        items={[
          item('1', 'GET /now', 59_000),
          item('2', 'PUT /min', 59 * MINUTE),
          item('3', 'PATCH /hour', 23 * 60 * MINUTE),
          item('4', 'DELETE /day', 6 * 24 * 60 * MINUTE),
          item('5', 'unnamed request', MINUTE),
          old,
        ]}
      />
    );
    const age = (path: string) =>
      screen.getByText(path).parentElement!.nextElementSibling!.textContent;
    expect(age('/now')).toBe('Just now');
    expect(age('/min')).toBe('59m ago');
    expect(age('/hour')).toBe('23h ago');
    expect(age('/day')).toBe('6d ago');
    expect(age('unnamed request')).toBe('1m ago');
    expect(age('/old')).toBe(new Date(old.ts).toLocaleDateString());
  });

  it('clears all only after a second click within three seconds', () => {
    vi.useFakeTimers();
    const on = handlers();
    renderApp(<HistorySidebar items={items} isOpen {...on} />);
    fireEvent.click(screen.getByText('Clear All'));
    act(() => void vi.advanceTimersByTime(3000));
    expect(screen.queryByText('Click to confirm')).toBeNull();
    fireEvent.click(screen.getByText('Clear All'));
    expect(on.onClearAll).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Click to confirm'));
    expect(on.onClearAll).toHaveBeenCalledOnce();
    expect(screen.getByText('Clear All')).toBeTruthy();
  });

  it('offers nothing to clear when empty and closes from the header', async () => {
    const on = handlers();
    const { user } = renderApp(<HistorySidebar items={[]} isOpen {...on} />);
    expect(screen.getByText('No history yet')).toBeTruthy();
    expect(screen.queryByText('Clear All')).toBeNull();
    await user.click(screen.getByTitle('Hide history'));
    expect(on.onToggle).toHaveBeenCalledOnce();
  });
});

describe('HistoryDropdown', () => {
  const open = async (list: HistoryItem[]) => {
    const on = handlers();
    const view = renderApp(
      <>
        <HistoryDropdown items={list} {...on} />
        <p>outside</p>
      </>
    );
    await view.user.click(screen.getByRole('button', { name: /History/ }));
    return { ...view, ...on };
  };

  it('says so when there is no history', async () => {
    await open([]);
    expect(screen.getByText('No history yet')).toBeTruthy();
  });

  it('selects a request and closes', async () => {
    const { user, onSelect } = await open(items);
    expect(screen.getAllByText(new Date(NOW).toLocaleString())).toHaveLength(2);
    await user.click(screen.getByText('GET /users'));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(items[0]);
    expect(screen.queryByText('Recent Requests')).toBeNull();
  });

  it('deletes a request without selecting it and stays open', async () => {
    const { user, onSelect, onDelete } = await open(items);
    const row = screen.getByText('POST /orders?x=1').parentElement!.parentElement!;
    await user.click(row.querySelector('button')!);
    expect(onDelete).toHaveBeenCalledExactlyOnceWith('2');
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByText('Recent Requests')).toBeTruthy();
  });

  it('clears all after confirmation, and forgets the confirmation when closed', async () => {
    const { user, onClearAll } = await open(items);
    await user.click(screen.getByText('Clear All'));
    await user.click(screen.getByText('Recent Requests'));
    expect(screen.getByText('Click to confirm')).toBeTruthy();
    await user.click(screen.getByText('outside'));
    expect(screen.queryByText('Recent Requests')).toBeNull();
    await user.click(screen.getByRole('button', { name: /History/ }));
    await user.click(screen.getByText('Clear All'));
    expect(onClearAll).not.toHaveBeenCalled();
    await user.click(screen.getByText('Click to confirm'));
    expect(onClearAll).toHaveBeenCalledOnce();
    expect(screen.queryByText('Recent Requests')).toBeNull();
  });
});
