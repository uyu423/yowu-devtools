import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import type { HistoryItem } from '../types';
import { HistorySidebar } from './HistorySidebar';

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
    const row = screen.getByText('/users').closest('li')!;
    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    expect(on.onDelete).toHaveBeenCalledExactlyOnceWith('1');
    expect(on.onSelect).toHaveBeenCalledOnce();
  });

  it('selects a request with the keyboard', async () => {
    const on = handlers();
    const { user } = renderApp(<HistorySidebar items={items} isOpen {...on} />);
    const row = screen.getByRole('button', { name: /GET\s*\/users/ });
    row.focus();
    await user.keyboard('{Enter}');
    expect(on.onSelect).toHaveBeenCalledExactlyOnceWith(items[0]);
  });

  it('filters by method or path without regard to case', async () => {
    const { user } = renderApp(<HistorySidebar items={items} isOpen {...handlers()} />);
    const search = screen.getByRole('textbox', { name: 'Search history...' });
    await user.type(search, 'post');
    expect(screen.getByText('/orders?x=1')).toBeTruthy();
    expect(screen.queryByText('/users')).toBeNull();
    await user.type(search, 'zzz');
    expect(screen.getByText('No matching history')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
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
    expect(age('/now')).toBe('now');
    expect(age('/min')).toBe('59 min. ago');
    expect(age('/hour')).toBe('23 hr. ago');
    expect(age('/day')).toBe('6 days ago');
    expect(age('unnamed request')).toBe('1 min. ago');
    expect(age('/old')).toBe(new Date(old.ts).toLocaleDateString('en-US'));
  });

  it('clears all only after a confirmation', async () => {
    const on = handlers();
    const { user } = renderApp(<HistorySidebar items={items} isOpen {...on} />);
    const question = () => screen.queryByRole('dialog', { name: 'Clear the history?' });
    await user.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(question()!.textContent).toContain('Saved requests: 2');
    await user.keyboard('{Escape}');
    expect(question()).toBeNull();
    expect(on.onClearAll).not.toHaveBeenCalled();
    expect(on.onToggle).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Clear All' }));
    await user.click(within(question()!).getByRole('button', { name: 'Clear All' }));
    expect(on.onClearAll).toHaveBeenCalledOnce();
    expect(question()).toBeNull();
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
