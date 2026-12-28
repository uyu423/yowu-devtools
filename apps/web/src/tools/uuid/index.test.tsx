import { fireEvent, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { uuidTool } from '.';

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('uuid'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const generated = () =>
  Array.from(document.querySelectorAll('code'), (node) => node.textContent!);
const regenerate = () => screen.getByRole('button', { name: 'Regenerate' });
const countInput = () => screen.getByRole('spinbutton');

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

beforeEach(() => {
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

describe('UUID v4', () => {
  it('generates one lowercase id with version 4 and RFC variant bits', () => {
    renderApp(<uuidTool.Component />);
    expect(generated()).toHaveLength(1);
    expect(generated()[0]).toMatch(UUID_V4);
    expect(screen.getByText('Generated IDs (1)')).toBeTruthy();
  });

  it('sets the version and variant bits when crypto.randomUUID is missing', () => {
    const { getRandomValues } = crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: getRandomValues.bind(crypto),
    });
    seed({ count: 100 });
    renderApp(<uuidTool.Component />);
    const ids = generated();
    expect(ids).toHaveLength(100);
    ids.forEach((id) => expect(id).toMatch(UUID_V4));
    expect(new Set(ids).size).toBe(100);
  });

  it('writes letters in the selected case and remembers the choice', async () => {
    const { user } = renderApp(<uuidTool.Component />);
    await user.selectOptions(
      screen.getByDisplayValue('lowercase'),
      'UPPERCASE'
    );
    expect(generated()[0]).toMatch(new RegExp(UUID_V4.source.replaceAll('a-f', 'A-F').replace('89ab', '89AB')));
    expect(
      JSON.parse(localStorage.getItem(buildToolStateKey('uuid'))!).state.format
    ).toBe('uppercase');
  });
});

describe('ULID', () => {
  it('encodes the timestamp as in the ULID specification example', () => {
    // The specification lists 1469918176385 -> 01ARYZ6S41
    vi.useFakeTimers({ toFake: ['Date'], now: 1469918176385 });
    seed({ type: 'ulid', format: 'uppercase' });
    renderApp(<uuidTool.Component />);
    expect(generated()[0]).toMatch(/^01ARYZ6S41[0-9A-HJKMNP-TV-Z]+$/);
  });

  it('sorts ids by creation time', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: 1_700_000_000_000 });
    seed({ type: 'ulid', format: 'uppercase' });
    renderApp(<uuidTool.Component />);
    const ids = generated();
    for (const step of [1, 31, 1000, 86_400_000]) {
      vi.setSystemTime(Date.now() + step);
      fireEvent.click(regenerate());
      ids.push(generated()[0]);
    }
    expect(new Set(ids).size).toBe(5);
    expect([...ids].sort()).toEqual(ids);
  });
});

describe('generation options', () => {
  it('explains the selected type', async () => {
    const { user } = renderApp(<uuidTool.Component />);
    expect(screen.getByText(/^Completely random UUID/)).toBeTruthy();
    const type = screen.getByDisplayValue('UUID v4 (random)');
    await user.selectOptions(type, 'uuid-v7');
    expect(screen.getByText(/^Timestamp-based UUID/)).toBeTruthy();
    await user.selectOptions(type, 'ulid');
    expect(screen.getByText(/^26-character identifier/)).toBeTruthy();
  });

  it('gives every version 7 id in a batch a different value', () => {
    seed({ type: 'uuid-v7', count: 50 });
    renderApp(<uuidTool.Component />);
    expect(new Set(generated()).size).toBe(50);
  });

  it('falls back to version 4 for an unknown stored type', () => {
    seed({ type: 'uuid-v99' });
    renderApp(<uuidTool.Component />);
    expect(generated()[0]).toMatch(UUID_V4);
  });

  it.each([
    ['5', 5],
    ['500', 100],
    ['-3', 1],
    ['', 1],
  ])('turns the count %j into %i ids', (typed, expected) => {
    seed({ count: 2 });
    renderApp(<uuidTool.Component />);
    fireEvent.change(countInput(), { target: { value: typed } });
    expect(generated()).toHaveLength(expected);
    expect(screen.getByText(`Generated IDs (${expected})`)).toBeTruthy();
  });

  it('replaces the ids on request and with Ctrl+Enter or Cmd+Enter', () => {
    renderApp(<uuidTool.Component />);
    const seen = [generated()[0]];
    fireEvent.click(regenerate());
    seen.push(generated()[0]);
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    seen.push(generated()[0]);
    fireEvent.keyDown(window, { key: 'Enter', metaKey: true });
    seen.push(generated()[0]);
    expect(new Set(seen).size).toBe(4);

    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    expect(generated()[0]).toBe(seen[3]);
  });

  it('returns to a single version 4 id after a reset', async () => {
    seed({ type: 'ulid', count: 3 });
    const { user } = renderApp(<uuidTool.Component />);
    expect(generated()).toHaveLength(3);
    await user.click(screen.getByTitle('Reset Tool'));
    expect(generated()).toHaveLength(1);
    expect(generated()[0]).toMatch(UUID_V4);
  });
});

describe('copying and sharing', () => {
  it('copies the only id', async () => {
    const { user } = renderApp(<uuidTool.Component />);
    await user.click(screen.getByTitle('Copy'));
    expect(await navigator.clipboard.readText()).toBe(generated()[0]);
    expect(toast.success).toHaveBeenCalledWith('ID copied to clipboard');
  });

  it('copies one id of a list, or all of them on separate lines', async () => {
    seed({ count: 3 });
    const { user } = renderApp(<uuidTool.Component />);
    await user.click(screen.getAllByTitle('Copy')[1]);
    expect(await navigator.clipboard.readText()).toBe(generated()[1]);
    await user.click(screen.getByRole('button', { name: 'Copy All' }));
    expect(await navigator.clipboard.readText()).toBe(generated().join('\n'));
    expect(toast.success).toHaveBeenCalledWith('All IDs copied to clipboard');
  });

  it('shares the options but not the generated ids', async () => {
    seed({ type: 'ulid', count: 2, format: 'uppercase' });
    const { user } = renderApp(<uuidTool.Component />, '/uuid/');
    await user.click(screen.getByTitle('Share State'));
    await user.click(screen.getByRole('button', { name: 'Copy Link' }));
    const link = new URL(await navigator.clipboard.readText());
    expect(link.pathname).toBe('/uuid/');
    expect(decodeSharePayload(link.hash.slice(3), 'uuid')).toEqual({
      type: 'ulid',
      count: 2,
      format: 'uppercase',
    });
  });
});
