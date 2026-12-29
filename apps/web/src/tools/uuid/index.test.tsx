import { fireEvent, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { readStoredTool } from '@/test/leavePage';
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
const countInput = () => screen.getByRole('spinbutton', { name: 'Count' });
const copyButton = (name = 'Copy') => screen.getByRole('button', { name });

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
    expect(screen.getByRole('heading', { name: 'Generated IDs' })).toBeTruthy();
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
    await user.click(screen.getByRole('button', { name: 'UPPERCASE' }));
    expect(generated()[0]).toMatch(new RegExp(UUID_V4.source.replaceAll('a-f', 'A-F').replace('89ab', '89AB')));
    expect(
      readStoredTool('uuid').state.format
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
    const choose = async (name: string) => {
      await user.click(screen.getByRole('button', { name: /^Type / }));
      await user.click(screen.getByRole('option', { name }));
    };
    await choose('UUID v7 (timestamp-based)');
    expect(screen.getByText(/^Timestamp-based UUID/)).toBeTruthy();
    await choose('ULID (shorter timestamp-based)');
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

  it('follows a count within the limits', () => {
    seed({ count: 2 });
    renderApp(<uuidTool.Component />);
    fireEvent.change(countInput(), { target: { value: '100' } });
    expect(generated()).toHaveLength(100);
  });

  it.each(['500', '-3', ''])('keeps the ids for the count %j and says why', (typed) => {
    seed({ count: 2 });
    renderApp(<uuidTool.Component />);
    const ids = generated();
    fireEvent.change(countInput(), { target: { value: typed } });
    fireEvent.blur(countInput());
    expect(generated()).toEqual(ids);
    expect(countInput().getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter a whole number from 1 to 100.')).toBeTruthy();
  });

  it('makes at most 100 ids for a link with a higher count', () => {
    seed({ count: 100_000_000 });
    renderApp(<uuidTool.Component />);
    expect(generated()).toHaveLength(100);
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
    await user.click(copyButton());
    expect(await navigator.clipboard.readText()).toBe(generated()[0]);
    expect(toast.success).toHaveBeenCalledWith('ID copied to clipboard');
  });

  it('copies one id of a list, or all of them on separate lines', async () => {
    seed({ count: 3 });
    const { user } = renderApp(<uuidTool.Component />);
    await user.click(copyButton('Copy 2'));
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

function rejectClipboard() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new Error('denied')
  );
}

describe('UUID v7', () => {
  // RFC 9562, appendix A.6: 1645557742000 ms is 017F22E2-79B0-7...
  const NOW = 1645557742000;
  const UUID_V7 =
    /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  it('has the layout of the RFC 9562 example', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    seed({ type: 'uuid-v7', count: 100 });
    renderApp(<uuidTool.Component />);
    expect(new Set(generated()).size).toBe(100);
    for (const id of generated()) {
      expect(id).toMatch(UUID_V7);
      expect(id.startsWith('017f22e2-79b0-7')).toBe(true);
    }
  });

  it.each([
    [0x00, '017f22e2-79b0-7000-8000-000000000000'],
    [0xff, '017f22e2-79b0-7fff-bfff-ffffffffffff'],
  ])('fills the 74 random bits from Web Crypto bytes %i', (byte, expected) => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      (array as Uint8Array).fill(byte);
      return array;
    });
    seed({ type: 'uuid-v7' });
    renderApp(<uuidTool.Component />);
    expect(generated()[0]).toBe(expected);
  });

  it('sorts by millisecond and never repeats', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    seed({ type: 'uuid-v7', count: 20 });
    renderApp(<uuidTool.Component />);
    const batches = [generated()];
    for (const step of [1, 15, 0xffff, 0x10000, 86_400_000, 2 ** 40]) {
      vi.setSystemTime(Date.now() + step);
      fireEvent.click(regenerate());
      batches.push(generated());
    }
    const all = batches.flat();
    expect(new Set(all).size).toBe(140);
    all.forEach((id) => expect(id).toMatch(UUID_V7));
    for (let i = 1; i < batches.length; i++) {
      const [latest] = [...batches[i - 1]].sort().reverse();
      const [earliest] = [...batches[i]].sort();
      expect(latest < earliest).toBe(true);
    }
  });
});

describe('ULID layout', () => {
  it('has 10 time and 16 random characters', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: 1469918176385 });
    seed({ type: 'ulid', format: 'uppercase', count: 100 });
    renderApp(<uuidTool.Component />);
    const ids = generated();
    ids.forEach((id) => expect(id).toMatch(/^01ARYZ6S41[0-9A-HJKMNP-TV-Z]{16}$/));
    expect(new Set(ids).size).toBe(100);
  });

  it('encodes the 80 random bits most significant bit first', () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      (array as Uint8Array).forEach((_, i, bytes) => (bytes[i] = i + 1));
      return array;
    });
    seed({ type: 'ulid', format: 'uppercase' });
    renderApp(<uuidTool.Component />);
    // 0x0102030405060708090A in Crockford Base32
    expect(generated()[0].slice(10)).toBe('041061050R3GG28A');
  });
});

describe('failed copies', () => {
  it('reports the failure and does not claim success', async () => {
    const { user } = renderApp(<uuidTool.Component />);
    rejectClipboard();
    await user.click(copyButton());
    await user.click(screen.getByRole('button', { name: 'Copy All' }));
    expect(toast.error).toHaveBeenCalledTimes(2);
    expect(toast.error).toHaveBeenCalledWith('Unable to copy to clipboard.');
    expect(toast.success).not.toHaveBeenCalled();
  });
});
