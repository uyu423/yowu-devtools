import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blockStorage, fillStorage } from '@/test/brokenStorage';
import {
  isRecord,
  onStorageProblem,
  safeLocalStorage,
  safeSessionStorage,
  startNewVisit,
} from './safeStorage';

const KEY = 'yowu-devtools:test';
const problems = vi.fn();
let stopListening: () => void;
/** Problems are told after the current code has finished */
const settled = () => Promise.resolve();

beforeEach(() => {
  problems.mockReset();
  stopListening = onStorageProblem(problems);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => stopListening());

describe.each([
  ['localStorage', safeLocalStorage],
  ['sessionStorage', safeSessionStorage],
] as const)('%s', (name, storage) => {
  it('reads, writes, lists and removes', async () => {
    expect(storage.read(KEY)).toBeNull();
    expect(storage.write(KEY, 'a')).toBe(true);
    expect(window[name].getItem(KEY)).toBe('a');
    expect(storage.read(KEY)).toBe('a');
    window[name].setItem('other', '');
    expect(storage.entries().sort()).toEqual([
      ['other', ''],
      [KEY, 'a'],
    ]);
    storage.remove(KEY);
    expect(window[name].getItem(KEY)).toBeNull();
    await settled();
    expect(problems).not.toHaveBeenCalled();
  });

  it('keeps values in memory while it is blocked', async () => {
    window[name].setItem(KEY, 'hidden');
    blockStorage();
    expect(storage.read(KEY)).toBeNull();
    expect(storage.entries()).toEqual([]);
    expect(storage.write(KEY, 'a')).toBe(false);
    expect(storage.read(KEY)).toBe('a');
    storage.remove(KEY);
    expect(storage.read(KEY)).toBeNull();
    await settled();
    expect(problems.mock.calls).toEqual([['notSaved']]);
  });

  it('keeps a change in memory when it is full', () => {
    window[name].setItem(KEY, 'old');
    fillStorage();
    expect(storage.write(KEY, 'new')).toBe(false);
    expect(storage.read(KEY)).toBe('new');
    expect(window[name].getItem(KEY)).toBe('old');

    // There is space again
    vi.mocked(Storage.prototype.setItem).mockRestore();
    expect(storage.write(KEY, 'newer')).toBe(true);
    expect(window[name].getItem(KEY)).toBe('newer');
    expect(storage.read(KEY)).toBe('newer');
  });
});

it('prefers what another tab stored later to a value in memory', () => {
  fillStorage();
  safeLocalStorage.write(KEY, 'mine');
  vi.mocked(Storage.prototype.setItem).mockRestore();
  localStorage.setItem(KEY, 'theirs');
  expect(safeLocalStorage.read(KEY)).toBe('theirs');
  // The older value does not come back
  localStorage.removeItem(KEY);
  expect(safeLocalStorage.read(KEY)).toBeNull();
});

it('does not replace a stored value the caller cannot read', async () => {
  localStorage.setItem(KEY, 'from the future');
  const canReplace = (stored: string) => stored === 'known';
  expect(safeLocalStorage.write(KEY, 'mine', { canReplace })).toBe(false);
  expect(localStorage.getItem(KEY)).toBe('from the future');
  expect(safeLocalStorage.read(KEY)).toBe('mine');
  await settled();
  expect(problems.mock.calls).toEqual([['kept']]);

  localStorage.setItem(KEY, 'known');
  expect(safeLocalStorage.write(KEY, 'mine', { canReplace })).toBe(true);
  // After the user has deleted the old data
  localStorage.setItem(KEY, 'from the future');
  safeLocalStorage.remove(KEY);
  expect(safeLocalStorage.write(KEY, 'mine', { canReplace })).toBe(true);
});

it('tells each kind of problem once per visit, and only for changes of the user', async () => {
  fillStorage();
  safeLocalStorage.write(KEY, 'a', { isSilent: true });
  await settled();
  expect(problems).not.toHaveBeenCalled();

  safeLocalStorage.write(KEY, 'b');
  safeLocalStorage.write('other', 'c');
  safeSessionStorage.write(KEY, 'd');
  expect(problems).not.toHaveBeenCalled();
  await settled();
  expect(problems.mock.calls).toEqual([['notSaved']]);

  localStorage.clear();
  startNewVisit();
  safeLocalStorage.write(KEY, 'e');
  await settled();
  expect(problems).toHaveBeenCalledTimes(2);

  stopListening();
  startNewVisit();
  safeLocalStorage.write(KEY, 'f');
  await settled();
  expect(problems).toHaveBeenCalledTimes(2);
});

describe('readJson', () => {
  const toName = (data: unknown) =>
    isRecord(data) && typeof data.name === 'string' ? data.name : null;

  it('returns what the validator makes of the data', () => {
    localStorage.setItem(KEY, '{"name":"json"}');
    expect(safeLocalStorage.readJson(KEY, toName)).toBe('json');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('returns null without a message when nothing is stored', () => {
    expect(safeLocalStorage.readJson(KEY, toName)).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each(['{s3cret', '["s3cret"]', 'null', '{"name":3}'])(
    'returns null for %s and does not quote it in the console',
    (stored) => {
      localStorage.setItem(KEY, stored);
      expect(safeLocalStorage.readJson(KEY, toName)).toBeNull();
      expect(vi.mocked(console.error).mock.calls).toEqual([
        [`Failed to read localStorage key "${KEY}"`],
      ]);
      expect(localStorage.getItem(KEY)).toBe(stored);
    }
  );

  it('returns null when the validator throws', () => {
    localStorage.setItem(KEY, '{}');
    const validate = (data: unknown) => (data as { a: { b: string } }).a.b;
    expect(safeLocalStorage.readJson(KEY, validate)).toBeNull();
  });
});
