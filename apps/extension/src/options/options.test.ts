// @vitest-environment jsdom
/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeChrome, type FakeChrome } from '../test/fakeChrome';
import html from './options.html?raw';

let extension: FakeChrome;

/** Opens the settings page with these granted origins */
async function open(...origins: string[]) {
  extension = createFakeChrome({ origins });
  vi.stubGlobal('chrome', extension.chrome);
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.replaceChildren(...page.body.children);
  vi.resetModules();
  await import('./options');
  await vi.waitFor(() => expect(extension.chrome.permissions.getAll).toHaveBeenCalled());
}

const byId = (id: string) => document.getElementById(id)!;
const domains = () =>
  [...document.querySelectorAll('.domain-url')].map((element) => element.textContent);
const removeButton = (index = 0) =>
  document.querySelectorAll<HTMLButtonElement>('#domains-list button')[index];
const removeAll = () => byId('remove-all-btn') as HTMLButtonElement;

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('settings page', () => {
  it('lists granted domains and the version', async () => {
    await open('https://a.test', 'https://b.test', 'chrome://favicon', 'chrome-extension://x');
    extension.granted.add('<all_urls>');
    await vi.waitFor(() => expect(domains()).toEqual(['https://a.test', 'https://b.test']));
    expect(byId('version').textContent).toBe('Version: 9.8.7');
    expect(byId('empty-state').style.display).toBe('none');
    expect(byId('actions').style.display).toBe('flex');
  });

  it('says so when nothing is granted', async () => {
    await open();
    await vi.waitFor(() => expect(byId('empty-state').style.display).toBe('block'));
    expect(byId('actions').style.display).toBe('none');
  });

  it('shows an empty list when Chrome reports no permissions or fails', async () => {
    await open('https://a.test');
    await vi.waitFor(() => expect(domains()).toHaveLength(1));
    extension.chrome.permissions.getAll.mockResolvedValue({});
    await extension.chrome.permissions.request({ origins: [] });
    await vi.waitFor(() => expect(domains()).toEqual([]));

    extension.chrome.permissions.getAll.mockRejectedValue(new Error('failed'));
    await extension.chrome.permissions.request({ origins: [] });
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(domains()).toEqual([]);
  });

  it('removes one domain', async () => {
    await open('https://a.test', 'https://b.test');
    await vi.waitFor(() => expect(domains()).toHaveLength(2));
    removeButton(0).click();
    await vi.waitFor(() => expect(domains()).toEqual(['https://b.test']));
    expect([...extension.granted]).toEqual(['https://b.test/*']);
    expect(byId('toast').textContent).toBe('Removed permission for https://a.test');
  });

  it.each([
    ['refuses', async () => false],
    [
      'fails',
      async () => {
        throw new Error('failed');
      },
    ],
  ])('keeps the domain when Chrome %s to remove it', async (_name, respond) => {
    await open('https://a.test');
    await vi.waitFor(() => expect(domains()).toHaveLength(1));
    extension.chrome.permissions.remove.mockImplementation(respond);
    removeButton().click();
    expect(removeButton().disabled).toBe(true);
    await vi.waitFor(() =>
      expect(byId('toast').textContent).toBe('Failed to remove permission')
    );
    expect(removeButton().disabled).toBe(false);
    expect(domains()).toEqual(['https://a.test']);
  });

  it('removes all domains only after confirmation', async () => {
    await open('https://a.test', 'https://b.test');
    await vi.waitFor(() => expect(domains()).toHaveLength(2));
    const confirm = vi.fn(() => false);
    vi.stubGlobal('confirm', confirm);
    removeAll().click();
    expect(extension.chrome.permissions.remove).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    removeAll().click();
    await vi.waitFor(() => expect(removeAll().disabled).toBe(false));
    expect(extension.granted.size).toBe(0);
    expect(domains()).toEqual([]);
    expect(byId('toast').textContent).toBe('All permissions removed');
  });

  it('hides the notification after three seconds', async () => {
    await open('https://a.test');
    await vi.waitFor(() => expect(domains()).toHaveLength(1));
    vi.useFakeTimers();
    try {
      removeButton().click();
      await vi.advanceTimersByTimeAsync(2999);
      expect(byId('toast').classList.contains('show')).toBe(true);
      await vi.advanceTimersByTimeAsync(1);
      expect(byId('toast').classList.contains('show')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
