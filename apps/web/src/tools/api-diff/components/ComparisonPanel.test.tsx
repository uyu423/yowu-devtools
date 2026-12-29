import { fireEvent, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import type { ResponseSide } from '../types';
import { compareBodies } from '../utils/comparison';
import { ComparisonPanel } from './ComparisonPanel';

const HEIGHT_KEY = STORAGE_KEYS.apiDiff.diffTableHeight;

const side = (rawBody: string | null, status: number | null = 200): ResponseSide => ({
  ok: status === 200,
  status,
  elapsedMs: 1,
  sizeBytes: 1,
  headers: {},
  rawBody,
});

type Props = ComponentProps<typeof ComparisonPanel>;
function setup(a: ResponseSide, b: ResponseSide, props: Partial<Props> = {}, entry = '/') {
  return renderApp(
    <ComparisonPanel
      responses={{ responseA: a, responseB: b }}
      comparison={compareBodies(a.rawBody, b.rawBody)}
      isComparing={false}
      isLoading={false}
      error={null}
      {...props}
    />,
    entry
  );
}
const DIFFERENT = [
  side('{"user":{"name":"Kim"},"a":0}'),
  side('{"user":{"name":null},"b":[1]}'),
] as const;
const cells = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

// It refuses the pointers of fireEvent, which are not pressed
beforeEach(() => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
});

describe('result', () => {
  it('says what to do before the first run', () => {
    renderApp(
      <ComparisonPanel
        responses={null}
        comparison={null}
        isComparing={false}
        isLoading={false}
        error={null}
      />
    );
    expect(
      screen.getByText('Run the request to compare the responses of both domains.')
    ).toBeTruthy();
    expect(screen.queryByText(/Responses are/)).toBeNull();
  });

  it.each([{ isLoading: true }, { isComparing: true }])('waits while %j', (props) => {
    setup(...DIFFERENT, { ...props, comparison: null });
    expect(screen.getByText('Processing...')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('confirms identical responses with their status', () => {
    setup(side('{"a":1,"b":2}', 404), side('{"b":2,"a":1}', 404));
    expect(screen.getByRole('status').textContent).toBe('Responses are identical404');
    expect(screen.getByText(/^No field differs/)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('lists each difference with both values and marks missing ones', () => {
    setup(...DIFFERENT);
    expect(screen.getByRole('status').textContent).toBe('Responses are different3200');
    expect(cells()).toEqual([
      ['user.name', '"Kim"', 'null'],
      ['a', '0', 'missing'],
      ['b', 'missing', '[1]'],
    ]);
  });

  it('calls equal bodies with another status different', () => {
    setup(side('1', 200), side('1', 500));
    expect(screen.getByRole('status').textContent).toBe('Responses are different200 / 500');
    expect(screen.getByText('The bodies are identical. Only the status differs.')).toBeTruthy();
  });

  it('explains that a failed request leaves nothing to compare', () => {
    setup(side('1'), side(null, null));
    expect(screen.getByRole('status').textContent).toBe('Responses are different200 / ?');
    expect(screen.getByText(/^There is nothing to compare/)).toBeTruthy();
  });

  it('explains why a comparison failed', () => {
    setup(...DIFFERENT, { comparison: null, error: { code: 'timeout', seconds: 10 } });
    expect(screen.getByRole('alert').textContent).toContain('10');
    expect(screen.queryByText(/Responses are/)).toBeNull();
  });

  it('shows many differences in steps', async () => {
    const items = Array.from({ length: 1200 }, (_item, index) => index);
    const { user } = setup(side(JSON.stringify(items)), side('[]'));
    expect(cells()).toHaveLength(500);
    await user.click(screen.getByRole('button', { name: 'And 700 more' }));
    expect(cells()).toHaveLength(1000);
    await user.click(screen.getByRole('button', { name: 'And 200 more' }));
    expect(cells()).toHaveLength(1200);
    expect(cells()[1199]).toEqual(['[1199]', '1199', 'missing']);
    expect(screen.queryByRole('button', { name: /^And/ })).toBeNull();
  });

  it('collapses and expands', async () => {
    const { user } = setup(...DIFFERENT);
    const toggle = screen.getByRole('button', { name: 'Details' });
    await user.click(toggle);
    expect(screen.queryByRole('table')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(toggle);
    expect(cells()).toHaveLength(3);
  });
});

describe('Text Diff', () => {
  it('opens in the current language with formatted JSON', async () => {
    const { user, location } = setup(
      side('{"a":[1]}'),
      side('<p>'),
      {},
      '/ko-KR/api-diff/'
    );
    await user.click(screen.getByRole('button', { name: 'Text Diff로 비교' }));
    expect(location().pathname).toBe('/ko-KR/diff/');
    expect(location().state).toEqual({ left: '{\n  "a": [\n    1\n  ]\n}', right: '<p>' });
  });

  it('gets an empty side when one request has no body', async () => {
    const { user, location } = setup(side(null, null), side('1'));
    await user.click(screen.getByRole('button', { name: 'Compare in Text Diff' }));
    expect(location().pathname).toBe('/diff/');
    expect(location().state).toEqual({ left: '', right: '1' });
  });

  it('is not offered without any body', () => {
    setup(side(null, null), side(null, null));
    expect(screen.queryByRole('button', { name: 'Compare in Text Diff' })).toBeNull();
  });
});

describe('height', () => {
  const height = () =>
    screen.getByRole('separator').previousElementSibling!.getAttribute('style');
  const handle = () => screen.getByRole('separator', { name: 'Resize comparison' });

  it('is the same in every state', () => {
    for (const responses of [DIFFERENT, [side('1'), side('1')] as const]) {
      const { unmount } = setup(...responses);
      expect(height()).toBe('height: 230px;');
      unmount();
    }
  });

  it('follows the pointer within 100 to 600 pixels and is stored at the end', () => {
    setup(...DIFFERENT);
    const write = () => localStorage.getItem(HEIGHT_KEY);
    fireEvent.pointerMove(handle(), { clientY: 900 });
    expect(height()).toBe('height: 230px;');
    fireEvent.pointerDown(handle(), { clientY: 500 });
    fireEvent.pointerMove(handle(), { clientY: 550 });
    expect(height()).toBe('height: 280px;');
    fireEvent.pointerMove(handle(), { clientY: 5000 });
    expect(height()).toBe('height: 600px;');
    fireEvent.pointerMove(handle(), { clientY: 0 });
    expect(height()).toBe('height: 100px;');
    fireEvent.pointerMove(handle(), { clientY: 520 });
    expect(write()).toBeNull();
    fireEvent.pointerUp(handle());
    fireEvent.pointerMove(handle(), { clientY: 900 });
    fireEvent.pointerUp(handle());
    expect(height()).toBe('height: 250px;');
    expect(write()).toBe('250');
  });

  it('changes with the keyboard and with buttons', async () => {
    const { user } = setup(...DIFFERENT);
    handle().focus();
    await user.keyboard('{ArrowDown}');
    expect(height()).toBe('height: 250px;');
    await user.keyboard('{ArrowUp}{ArrowUp}x');
    expect(height()).toBe('height: 210px;');
    await user.keyboard('{End}');
    expect(handle().getAttribute('aria-valuenow')).toBe('600');
    const taller = screen.getByRole<HTMLButtonElement>('button', { name: 'Make comparison taller' });
    expect(taller.disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Make comparison shorter' }));
    expect(height()).toBe('height: 540px;');
    expect(localStorage.getItem(HEIGHT_KEY)).toBe('540');
    await user.keyboard('{Home}');
  });

  it.each([
    ['320', 320],
    ['99999', 600],
    ['5', 100],
    ['tall', 230],
  ])('restores a stored height of %s as %i pixels', (stored, expected) => {
    localStorage.setItem(HEIGHT_KEY, stored);
    setup(...DIFFERENT);
    expect(height()).toBe(`height: ${expected}px;`);
    expect(localStorage.getItem(HEIGHT_KEY)).toBe(stored);
  });
});
