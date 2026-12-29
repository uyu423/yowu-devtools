import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { renderApp } from '@/test/renderApp';
import { ComponentsPage } from './ComponentsPage';

const PATH = '/dev/components/';

describe('ComponentsPage', () => {
  it('has an address in development, also with a language', async () => {
    renderApp(<App />, `/ko-KR${PATH}`);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Shared components' })
    ).toBeTruthy();
  });

  it('gives every control a name', () => {
    vi.spyOn(console, 'error');
    renderApp(<ComponentsPage />, PATH);
    for (const role of ['button', 'textbox', 'checkbox', 'radio', 'switch', 'tab']) {
      const controls = screen.getAllByRole(role);
      const named = screen.getAllByRole(role, { name: /\S/ });
      expect(controls.filter((control) => !named.includes(control))).toEqual([]);
    }
    // React reports wrong nesting and missing keys there
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([
    ['dialog', 'Dialog'],
    ['long-dialog', /^Restablecer/],
    ['confirm', 'Delete all presets?'],
    ['drawer', 'Drawer'],
    ['left-drawer', 'Drawer'],
    ['presets', 'Presets'],
    ['no-presets', 'Presets'],
    ['history', 'History (2)'],
    ['share-secrets', 'Share API Tester'],
  ])('opens %s by its address and returns the focus to its button', async (id, name) => {
    const { user } = renderApp(<ComponentsPage />, `${PATH}?open=${id}`);
    const dialog = screen.getByRole('dialog', { name });
    expect(within(dialog).getAllByRole('button').length).toBeGreaterThan(0);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();

    const button = screen.getByRole('button', { name: id });
    await user.click(button);
    expect(screen.getByRole('dialog', { name })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(button);
  });
});
