import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildUiKey } from '@/lib/storageKeys';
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

  it('remembers the width', () => {
    renderPanels({ storageKey: 'demo:split' });
    fireEvent.mouseDown(divider());
    fireEvent.mouseMove(document, { clientX: 400 });
    expect(localStorage.getItem(KEY)).toBe('30');
  });

  it('restores a saved width', () => {
    localStorage.setItem(KEY, '35');
    expect(renderPanels({ storageKey: 'demo:split' }).widths()).toEqual([35, 65]);
  });

  it.each(['oops', '5', '95'])('ignores the unusable saved width "%s"', (saved) => {
    localStorage.setItem(KEY, saved);
    expect(renderPanels({ storageKey: 'demo:split' }).widths()).toEqual([50, 50]);
  });

  it('removes the divider when the right panel is expanded', () => {
    renderPanels({ expandRightPanel: true });
    expect(screen.queryByTitle(/drag to resize/i)).toBeNull();
    expect(screen.getByText('Right')).toBeTruthy();
  });
});
