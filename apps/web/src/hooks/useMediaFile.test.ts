import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useMediaFile } from './useMediaFile';

const revoked = () => vi.mocked(URL.revokeObjectURL).mock.calls.flat();
const file = (name: string) => new File(['x'], name);

/** Files are read until the test answers for their URL */
function setup() {
  const answers = new Map<
    string,
    { resolve: (info: string) => void; reject: (error: Error) => void }
  >();
  const read = (url: string) =>
    new Promise<string>((resolve, reject) => {
      answers.set(url, { resolve, reject });
    });
  return { answers, ...renderHook(() => useMediaFile(read)) };
}

beforeEach(() => {
  let urls = 0;
  URL.createObjectURL = vi.fn(() => `blob:${++urls}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  Reflect.deleteProperty(URL, 'createObjectURL');
  Reflect.deleteProperty(URL, 'revokeObjectURL');
});

it('opens a file and frees it when another one is open', async () => {
  const { answers, result, unmount } = setup();
  const first = file('a.png');
  await act(async () => {
    const opened = result.current.open(first);
    answers.get('blob:1')!.resolve('10 x 10');
    expect(await opened).toBe('10 x 10');
  });
  expect(result.current.media).toEqual({
    file: first,
    url: 'blob:1',
    info: '10 x 10',
  });

  let opened!: Promise<string | null>;
  act(() => void (opened = result.current.open(file('b.png'))));
  // Still shown while the next one is read
  expect(result.current.media?.url).toBe('blob:1');
  expect(revoked()).toEqual([]);
  await act(async () => {
    answers.get('blob:2')!.resolve('20 x 20');
    await opened;
  });
  expect(result.current.media?.url).toBe('blob:2');
  expect(revoked()).toEqual(['blob:1']);
  unmount();
  expect(revoked()).toEqual(['blob:1', 'blob:2']);
});

it('keeps the open file when the next one is broken', async () => {
  const { answers, result } = setup();
  await act(async () => {
    const opened = result.current.open(file('a.png'));
    answers.get('blob:1')!.resolve('ok');
    await opened;
    const broken = result.current.open(file('b.png'));
    answers.get('blob:2')!.reject(new Error('broken'));
    await expect(broken).rejects.toThrow('broken');
  });
  expect(result.current.media?.url).toBe('blob:1');
  expect(revoked()).toEqual(['blob:2']);
});

it.each([
  ['resolves', true],
  ['fails', false],
])('ignores a slow file that %s after a later one', async (_, works) => {
  const { answers, result } = setup();
  await act(async () => {
    const slow = result.current.open(file('slow.png'));
    const quick = result.current.open(file('quick.png'));
    answers.get('blob:2')!.resolve('quick');
    expect(await quick).toBe('quick');
    if (works) answers.get('blob:1')!.resolve('slow');
    else answers.get('blob:1')!.reject(new Error('broken'));
    expect(await slow).toBeNull();
  });
  expect(result.current.media?.info).toBe('quick');
  expect(revoked()).toEqual(['blob:1']);
});

it.each(['close', 'unmount'] as const)(
  'frees a file that is still read on %s',
  async (action) => {
    const { answers, result, unmount } = setup();
    await act(async () => {
      const opened = result.current.open(file('a.png'));
      if (action === 'close') result.current.close();
      else unmount();
      answers.get('blob:1')!.resolve('late');
      expect(await opened).toBeNull();
    });
    expect(result.current.media).toBeNull();
    expect(revoked()).toEqual(['blob:1']);
  }
);

it('closes the open file', async () => {
  const { answers, result } = setup();
  await act(async () => {
    const opened = result.current.open(file('a.png'));
    answers.get('blob:1')!.resolve('ok');
    await opened;
  });
  act(() => result.current.close());
  expect(result.current.media).toBeNull();
  expect(revoked()).toEqual(['blob:1']);
});
