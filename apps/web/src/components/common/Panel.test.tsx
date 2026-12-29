import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { Panel } from './Panel';

describe('Panel', () => {
  it('has a heading with help, a state and actions outside of it', async () => {
    const { user } = renderApp(
      <Panel
        title="Parameters"
        help="Part after the question mark"
        summary={<span>2</span>}
        actions={<button>Copy all</button>}
      >
        Content
      </Panel>
    );
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading.textContent).toBe('Parameters');
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy all' })).toBeTruthy();
    expect(screen.getByText('Content')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Parameters/ }));
    expect(screen.getByText('Part after the question mark')).toBeTruthy();
  });

  it('can be a part of another section', () => {
    renderApp(
      <Panel title="Details" headingLevel={3}>
        Content
      </Panel>
    );
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe(
      'Details'
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('has no header without a title', () => {
    const { container } = renderApp(<Panel>Content</Panel>);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.firstElementChild!.children).toHaveLength(1);
  });
});
