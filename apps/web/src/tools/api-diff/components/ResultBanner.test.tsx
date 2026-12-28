import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import type { ComparisonResult } from '../types';
import { ResultBanner } from '.';

const HEIGHT_KEY = STORAGE_KEYS.apiDiff.diffTableHeight;
const comparison = (overrides: Partial<ComparisonResult> = {}): ComparisonResult => ({
  isSame: false,
  statusSame: true,
  bodySame: false,
  statusA: 200,
  statusB: 200,
  differentFields: [
    { path: 'user.name', valueA: 'Kim', valueB: null },
    { path: 'only.a', valueA: 0, valueB: undefined },
    { path: 'only.b', valueA: undefined, valueB: [1] },
  ],
  ...overrides,
});
const cells = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

describe('ResultBanner', () => {
  it('shows nothing before both responses can be compared', () => {
    renderApp(
      <>
        <ResultBanner comparison={comparison()} hasResponses={false} />
        <ResultBanner comparison={null} hasResponses />
      </>
    );
    expect(screen.queryByText(/Responses are/)).toBeNull();
  });

  it('confirms identical responses with their status', () => {
    renderApp(
      <ResultBanner
        hasResponses
        comparison={comparison({ isSame: true, bodySame: true, statusA: 404, statusB: 404, differentFields: [] })}
      />
    );
    expect(screen.getByText('Responses are identical')).toBeTruthy();
    expect(screen.getByText('404')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('lists each difference with both values and marks missing ones', () => {
    renderApp(<ResultBanner hasResponses comparison={comparison()} />);
    expect(screen.getByText('Responses are different')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(cells()).toEqual([
      ['user.name', '"Kim"', 'null'],
      ['only.a', '0', 'missing'],
      ['only.b', 'missing', '[1]'],
    ]);
  });

  it('shows both statuses when they differ, with a mark for a failed request', () => {
    renderApp(
      <ResultBanner
        hasResponses
        comparison={comparison({ statusSame: false, statusA: 200, statusB: null, differentFields: [] })}
      />
    );
    expect(screen.getByText('200 / ?')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('collapses and expands the table', async () => {
    const { user } = renderApp(<ResultBanner hasResponses comparison={comparison()} />);
    const toggle = screen.getByRole('button');
    await user.click(toggle);
    expect(screen.queryByRole('table')).toBeNull();
    await user.click(toggle);
    expect(cells()).toHaveLength(3);
  });

  it('opens Text Diff in the current language with formatted JSON', async () => {
    const { user, location } = renderApp(
      <ResultBanner hasResponses comparison={comparison()} rawBodyA='{"a":[1]}' rawBodyB="<p>" />,
      '/ko-KR/api-diff/'
    );
    await user.click(screen.getAllByRole('button')[0]);
    expect(location().pathname).toBe('/ko-KR/diff/');
    expect(location().state).toEqual({ left: '{\n  "a": [\n    1\n  ]\n}', right: '<p>' });
  });

  it('sends an empty side to Text Diff when one request has no body', async () => {
    const { user, location } = renderApp(
      <ResultBanner hasResponses comparison={comparison()} rawBodyA={null} rawBodyB="1" />
    );
    await user.click(screen.getByRole('button', { name: 'Compare in Text Diff' }));
    expect(location().pathname).toBe('/diff/');
    expect(location().state).toEqual({ left: '', right: '1' });
  });
});

describe('table height', () => {
  const setup = () => {
    renderApp(<ResultBanner hasResponses comparison={comparison()} />);
    const scroller = screen.getByRole('table').parentElement!;
    return { height: () => scroller.style.height, handle: scroller.nextElementSibling! };
  };

  it('follows the drag handle within 100 to 600 pixels and is remembered', () => {
    const { height, handle } = setup();
    expect(height()).toBe('230px');
    fireEvent.mouseDown(handle, { clientY: 500 });
    fireEvent.mouseMove(document, { clientY: 550 });
    expect(height()).toBe('280px');
    fireEvent.mouseMove(document, { clientY: 5000 });
    expect(height()).toBe('600px');
    fireEvent.mouseMove(document, { clientY: 0 });
    expect(height()).toBe('100px');
    fireEvent.mouseMove(document, { clientY: 520 });
    fireEvent.mouseUp(document);
    fireEvent.mouseMove(document, { clientY: 900 });
    expect(height()).toBe('250px');
    expect(localStorage.getItem(HEIGHT_KEY)).toBe('250');
  });

  it.each([
    ['320', '320px'],
    ['99999', '600px'],
    ['5', '100px'],
    ['tall', '230px'],
  ])('restores a stored height of %s as %s', (stored, expected) => {
    localStorage.setItem(HEIGHT_KEY, stored);
    expect(setup().height()).toBe(expected);
  });
});
