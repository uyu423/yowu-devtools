import { screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import '@/test/loadTools';
import { renderApp } from '@/test/renderApp';
import { fetchSiteFile } from '@/test/sitePages';
import { stubScreen } from '@/test/stubScreen';
import { TOOL_RESULTS } from '@/test/toolResults';
import { tools } from '@/tools';

/** Rules that jsdom cannot judge: it loads no stylesheet and lays nothing out */
const NOT_IN_JSDOM = {
  // Needs rendered colours; designTokens.test.ts checks the pairs of tokens
  'color-contrast': { enabled: false },
  // Compares the colour of a link with that of the text around it
  'link-in-text-block': { enabled: false },
  // Needs sizes to know which area scrolls
  'scrollable-region-focusable': { enabled: false },
};

/** One line for each element that breaks a rule */
async function violations() {
  const { violations } = await axe.run(document, {
    rules: NOT_IN_JSDOM,
    resultTypes: ['violations'],
  });
  return violations.flatMap(({ id, help, nodes }) =>
    nodes.map(({ target }) => `${id}: ${help} (${target.join(' ')})`)
  );
}

/** The page as the user gets it, with the text below a tool */
async function open(path: string) {
  const view = renderApp(<App />, path);
  if (path !== '/') {
    await vi.waitFor(() =>
      expect(document.querySelector('.min-h-80 section')).not.toBeNull()
    );
  }
  return view;
}

beforeEach(() => {
  // What index.html puts around the app
  document.documentElement.lang = 'en-US';
  // jsdom loads no stylesheet. A file field with this class is there for no
  // one: a button opens it.
  const style = document.createElement('style');
  style.textContent = 'input[type="file"].hidden { display: none }';
  document.head.replaceChildren(style);
  vi.stubGlobal('fetch', vi.fn(fetchSiteFile));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no canvas; Image Studio asks it for the supported formats
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
    'data:image/png;base64,'
  );
  // axe asks for it to recognise fonts that draw icons; there are none
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('axe finds nothing', () => {
  it('on the home page', async () => {
    await open('/');
    expect(await violations()).toEqual([]);
  });

  // The other pages have the small layout, where the sidebar is out of reach
  it('on a large screen', async () => {
    stubScreen(true);
    await open('/json/');
    expect(screen.getByRole('complementary').inert).toBeFalsy();
    expect(await violations()).toEqual([]);
  });

  it.each(tools.map(({ path }) => path))('on %s/', async (path) => {
    await open(`${path}/`);
    expect(await violations()).toEqual([]);
  });

  it('has a result for every tool', () => {
    expect(Object.keys(TOOL_RESULTS).sort()).toEqual(
      tools.map(({ id }) => id).sort()
    );
  });

  // The stored state of an earlier visit instead of typing, which is slow
  it.each(tools.map(({ id, path }) => [path, id]))(
    'on %s/ with a result',
    async (path, id) => {
      const { state, prepare, start, isShown } = TOOL_RESULTS[id];
      prepare?.();
      if (state) {
        localStorage.setItem(
          `yowu-devtools:${id}:state`,
          JSON.stringify({ state, updatedAt: Date.now() })
        );
      }
      await open(`${path}/`);
      await start?.();
      await vi.waitFor(() => expect(isShown()).toBe(true), { timeout: 5000 });
      expect(await violations()).toEqual([]);
    },
    20_000
  );

  it('in an open dialog', async () => {
    const { user } = await open('/json/');
    await user.click(screen.getByRole('button', { name: /share/i }));
    await screen.findByRole('dialog');
    expect(await violations()).toEqual([]);
  });

  it('in the command palette', async () => {
    const { user } = await open('/');
    await user.keyboard('{Control>}k{/Control}');
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('combobox'), 'js');
    expect(within(dialog).getAllByRole('option').length).toBeGreaterThan(0);
    expect(await violations()).toEqual([]);
  });

  it('in the open menu of a small screen', async () => {
    const { user } = await open('/');
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('in an open select', async () => {
    const { user } = await open('/hash/');
    await user.click(screen.getByRole('button', { name: /^Algorithm / }));
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(await violations()).toEqual([]);
  });
});
