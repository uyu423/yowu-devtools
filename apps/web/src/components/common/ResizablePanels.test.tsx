import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildUiKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { ResizablePanels } from './ResizablePanels';

const KEY = buildUiKey('demo:split');

function renderPanels(props: Partial<Parameters<typeof ResizablePanels>[0]> = {}) {
  const { container } = render(
    <ResizablePanels leftPanel={<p>Left</p>} rightPanel={<p>Right</p>} {...props} />
  );
  const root = container.firstElementChild as HTMLElement;
  return {
    widths: () =>
      ['--left-panel-width', '--right-panel-width'].map((name) =>
        parseFloat(root.style.getPropertyValue(name).replace('calc(', ''))
      ),
  };
}
const divider = () => screen.getByTitle(/drag to resize/i);

beforeEach(() => {
  // The layout is 1000px wide and starts 100px from the left edge
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 0, 1000, 500)
  );
});

describe('ResizablePanels', () => {
  it('splits the space evenly by default', () => {
    const { widths } = renderPanels();
    expect(screen.getByText('Left')).toBeTruthy();
    expect(screen.getByText('Right')).toBeTruthy();
    expect(widths()).toEqual([50, 50]);
  });

  it.each(['20', '50', '62.5', '80'])(
    'fills its container without overflow when the left panel has %s percent',
    (saved) => {
      localStorage.setItem(KEY, saved);
      renderPanels({ storageKey: 'demo:split' });
      const [left, separator, right] = screen.getByText('Left').parentElement!.parentElement!
        .children as unknown as HTMLElement[];
      const root = left.parentElement!;

      /** Size in rem of a Tailwind class such as w-1.5: one step is 0.25rem */
      const size = (element: Element, pattern: RegExp) =>
        Number(pattern.exec(element.className)![1]) / 4;
      const panel = (element: Element) => {
        const name = /(?:^| )xl:w-\[var\((--[\w-]+)\)\]/.exec(element.className)![1];
        const [, percent, length, unit] = /^calc\(([\d.]+)% - ([\d.]+)(px|rem)\)$/.exec(
          root.style.getPropertyValue(name)
        )!;
        return {
          percent: Number(percent),
          rem: Number(length) / (unit === 'px' ? 16 : 1),
        };
      };

      expect(panel(left).percent).toBe(Number(saved));
      expect(panel(left).percent + panel(right).percent).toBe(100);
      expect(panel(left).rem + panel(right).rem).toBe(
        2 * size(root, /(?:^| )xl:gap-([\d.]+)/) + size(separator, /(?:^| )w-([\d.]+)/)
      );
      // The middle of the divider is at the saved percentage, under the pointer
      expect(panel(left).rem).toBe(panel(right).rem);
    }
  );

  it('follows the mouse while dragging and stops on release', () => {
    const { widths } = renderPanels();
    fireEvent.mouseMove(document, { clientX: 800 });
    expect(widths()).toEqual([50, 50]);

    fireEvent.mouseDown(divider());
    expect(document.body.style.userSelect).toBe('none');
    fireEvent.mouseMove(document, { clientX: 400 });
    expect(widths()).toEqual([30, 70]);

    fireEvent.mouseUp(document);
    expect(document.body.style.userSelect).toBe('');
    fireEvent.mouseMove(document, { clientX: 800 });
    expect(widths()).toEqual([30, 70]);
  });

  it('follows a finger while dragging and stops on release', () => {
    const { widths } = renderPanels();
    fireEvent.touchStart(divider());
    fireEvent.touchMove(document, { touches: [{ clientX: 700 }] });
    expect(widths()).toEqual([60, 40]);
    fireEvent.touchMove(document, { touches: [{ clientX: 5000 }] });
    expect(widths()).toEqual([80, 20]);
    fireEvent.touchEnd(document);
    fireEvent.touchMove(document, { touches: [{ clientX: 400 }] });
    expect(widths()).toEqual([80, 20]);
  });

  it('keeps the left panel between the limits', () => {
    const { widths } = renderPanels({ minLeftWidth: 25, maxLeftWidth: 60 });
    fireEvent.mouseDown(divider());
    fireEvent.mouseMove(document, { clientX: 0 });
    expect(widths()).toEqual([25, 75]);
    fireEvent.mouseMove(document, { clientX: 1100 });
    expect(widths()).toEqual([60, 40]);
  });

  it('returns to the initial width on double click', () => {
    const { widths } = renderPanels({ initialLeftWidth: 40 });
    fireEvent.mouseDown(divider());
    fireEvent.mouseMove(document, { clientX: 800 });
    fireEvent.mouseUp(document);
    expect(widths()).toEqual([70, 30]);
    fireEvent.doubleClick(divider());
    expect(widths()).toEqual([40, 60]);
  });

  it('stores the width once, when the user lets go', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    renderPanels({ storageKey: 'demo:split' });
    fireEvent.mouseDown(divider());
    for (const clientX of [600, 500, 400]) {
      fireEvent.mouseMove(document, { clientX });
    }
    expect(write).not.toHaveBeenCalled();
    fireEvent.mouseUp(document);
    expect(write.mock.calls).toEqual([[KEY, '30']]);
    // A click on the divider changes nothing
    fireEvent.mouseDown(divider());
    fireEvent.mouseUp(document);
    expect(write).toHaveBeenCalledOnce();
  });

  it.each(['touchEnd', 'touchCancel'] as const)(
    'stores the width after a finger with %s',
    (end) => {
      renderPanels({ storageKey: 'demo:split' });
      fireEvent.touchStart(divider());
      fireEvent.touchMove(document, { touches: [{ clientX: 700 }] });
      fireEvent[end](document);
      expect(localStorage.getItem(KEY)).toBe('60');
    }
  );

  it('stores every step of keys and buttons, but nothing at the limit', async () => {
    const user = userEvent.setup();
    renderPanels({ storageKey: 'demo:split', maxLeftWidth: 60 });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(localStorage.getItem(KEY)).toBe('55');
    await user.click(screen.getByRole('button', { name: 'Move divider right' }));
    expect(localStorage.getItem(KEY)).toBe('60');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    act(() => screen.getByRole('separator').focus());
    await user.keyboard('{ArrowRight}');
    expect(write).not.toHaveBeenCalled();
    fireEvent.doubleClick(divider());
    expect(localStorage.getItem(KEY)).toBe('50');
  });

  it('restores a saved width', () => {
    localStorage.setItem(KEY, '35');
    expect(renderPanels({ storageKey: 'demo:split' }).widths()).toEqual([35, 65]);
  });

  it.each(['oops', '5', '95'])('ignores the unusable saved width "%s"', (saved) => {
    localStorage.setItem(KEY, saved);
    expect(renderPanels({ storageKey: 'demo:split' }).widths()).toEqual([50, 50]);
  });

  it('is resized with the keyboard', async () => {
    const user = userEvent.setup();
    const { widths } = renderPanels({
      initialLeftWidth: 40,
      minLeftWidth: 25,
      maxLeftWidth: 60,
    });
    const handle = screen.getByRole('separator', { name: 'Resize panels' });
    const value = () => handle.getAttribute('aria-valuenow');
    await user.tab();
    expect(document.activeElement).toBe(handle);
    expect(value()).toBe('40');
    expect(handle.getAttribute('aria-valuemin')).toBe('25');
    expect(handle.getAttribute('aria-valuemax')).toBe('60');

    await user.keyboard('{ArrowRight}');
    expect(widths()).toEqual([45, 55]);
    expect(value()).toBe('45');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(widths()).toEqual([35, 65]);
    await user.keyboard('{End}{ArrowRight}');
    expect(widths()).toEqual([60, 40]);
    await user.keyboard('{Home}{ArrowLeft}');
    expect(widths()).toEqual([25, 75]);
    await user.keyboard('x');
    expect(widths()).toEqual([25, 75]);
    await user.keyboard('{Enter}');
    expect(widths()).toEqual([40, 60]);
  });

  it('is resized with single clicks, without dragging', async () => {
    const user = userEvent.setup();
    const { widths } = renderPanels({
      initialLeftWidth: 40,
      minLeftWidth: 25,
      maxLeftWidth: 60,
    });
    const left = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Move divider left',
    });
    const right = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Move divider right',
    });

    await user.click(right);
    expect(widths()).toEqual([50, 50]);
    // The click must not start a drag
    fireEvent.mouseMove(document, { clientX: 400 });
    expect(widths()).toEqual([50, 50]);

    await user.click(right);
    expect(widths()).toEqual([60, 40]);
    expect(right.disabled).toBe(true);

    await user.click(left);
    await user.click(left);
    await user.click(left);
    expect(widths()).toEqual([30, 70]);
    await user.click(left);
    expect(widths()).toEqual([25, 75]);
    expect(left.disabled).toBe(true);
    expect(right.disabled).toBe(false);
  });

  it('keeps the divider a single tab stop and its buttons outside of it', async () => {
    const user = userEvent.setup();
    renderPanels({ rightPanel: <button>Next</button> });
    const separator = screen.getByRole('separator');
    expect(separator.querySelector('button')).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(separator);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('Next'));
  });

  it('explains the divider in the current language', () => {
    renderApp(
      <ResizablePanels leftPanel={null} rightPanel={null} />,
      '/ko-KR/'
    );
    expect(
      screen.getByRole('separator', { name: '패널 크기 조절' }).title
    ).toBe('드래그하여 크기 조절, 더블 클릭하여 초기화');
  });

  it('removes the divider when the right panel is expanded', () => {
    renderPanels({ expandRightPanel: true });
    expect(screen.queryByTitle(/drag to resize/i)).toBeNull();
    expect(screen.getByText('Right')).toBeTruthy();
  });
});
