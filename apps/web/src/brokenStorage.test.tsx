import { act, screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { I18N } from '@/i18n';
import { onStorageProblem } from '@/lib/safeStorage';
import { buildToolStateKey, STORAGE_KEYS } from '@/lib/storageKeys';
import { toolLoader } from '@/lib/toolLoader';
import { blockStorage, fillStorage } from '@/test/brokenStorage';
import '@/test/loadTools';
import { renderApp } from '@/test/renderApp';
import { stubScreen } from '@/test/stubScreen';
import { getToolI18nKey, tools } from '@/tools';
import type { ToolModule } from '@/tools/types';

const NOT_SAVED =
  'Your browser could not save this change. It is kept until you reload or close this page.';

const problems = vi.fn();
let stopListening: () => void;

beforeEach(() => {
  problems.mockReset();
  stopListening = onStorageProblem(problems);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no canvas; Image Studio asks it for the supported formats
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
    'data:image/png;base64,'
  );
});
afterEach(() => {
  stopListening();
  // Sonner replays visible toasts to the next test
  toast.dismiss();
});

const heading = () =>
  within(screen.getByRole('main')).getByRole('heading', { level: 1 });

const TEXTS = I18N['en-US'].tool as unknown as Record<string, { title: string }>;

async function expectToOpen({ id, path }: (typeof tools)[number]) {
  renderApp(<App />, path);
  expect(heading().textContent).toBe(TEXTS[getToolI18nKey(id)].title);
  await act(async () => {});
  // Nothing was changed by the user yet
  expect(problems).not.toHaveBeenCalled();
}

const allStored = () =>
  Object.fromEntries(
    Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)])
  );

describe.each(tools)('$id opens', (tool) => {
  it('when the browser blocks the storage', async () => {
    blockStorage();
    await expectToOpen(tool);
  });

  it('when the storage is full', async () => {
    fillStorage();
    await expectToOpen(tool);
  });

  it('with damaged data, which stays as it is', async () => {
    for (const group of Object.values(STORAGE_KEYS)) {
      for (const key of Object.values(group)) localStorage.setItem(key, '{oops');
    }
    // Fields of a wrong type, for example of another version
    const { defaultState } = toolLoader.get(tool.id) as ToolModule<object>;
    const state = Object.fromEntries(
      Object.entries(defaultState).map(([name, value]) => [
        name,
        typeof value === 'string' || typeof value === 'object' ? 5 : value,
      ])
    );
    localStorage.setItem(
      buildToolStateKey(tool.id),
      JSON.stringify({ state, updatedAt: 1 })
    );
    const before = allStored();
    await expectToOpen(tool);
    expect(allStored()).toEqual(before);
  });
});

describe('without a usable storage', () => {
  it('opens the home page', async () => {
    blockStorage();
    renderApp(<App />, '/');
    expect(heading()).toBeTruthy();
    await act(async () => {});
    expect(problems).not.toHaveBeenCalled();
  });

  it('says once that changes are lost, and keeps them for this visit', async () => {
    blockStorage();
    stubScreen(true);
    const { user, location } = renderApp(<App />, '/json/');
    await user.click(screen.getByRole('button', { name: 'Dark Mode' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(await screen.findAllByText(NOT_SAVED)).toHaveLength(1);

    // The language is a change as well, but the user knows already
    await user.click(
      screen.getByRole('button', { name: 'Select Language English' })
    );
    await user.click(screen.getByRole('option', { name: '한국어' }));
    expect(location().pathname).toBe('/ko-KR/json/');
    expect(problems.mock.calls).toEqual([['notSaved']]);
  });

  it('lets the user choose English in a browser of another language', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ko-KR');
    blockStorage();
    stubScreen(true);
    const { user, location } = renderApp(<App />, '/json/');
    await user.click(screen.getByRole('button', { name: '언어 선택 한국어' }));
    await user.click(screen.getByRole('option', { name: 'English' }));
    expect(location().pathname).toBe('/json/');
    expect(
      screen.getByRole('button', { name: 'Select Language English' })
    ).toBeTruthy();
  });
});

it('points to the storage manager when damaged data is in the way', async () => {
  localStorage.setItem(STORAGE_KEYS.common.favorites, '{oops');
  stubScreen(true);
  const { user } = renderApp(<App />, '/json/');
  await user.click(
    screen.getAllByRole('button', { name: /^Add .+ to favorites$/ })[0]
  );
  expect(
    await screen.findByText(/delete the old data in the “Local storage manager”/)
  ).toBeTruthy();
  expect(localStorage.getItem(STORAGE_KEYS.common.favorites)).toBe('{oops');
  expect(problems.mock.calls).toEqual([['kept']]);
});
