import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18N } from '@/i18n';
import { renderApp } from '@/test/renderApp';
import { DEFAULT_STATE } from '../state';
import type { ResponseSide, ResponseTab } from '../types';
import { DifferenceTable } from './DifferenceTable';
import { HistorySidebar } from './HistorySidebar';
import { RequestForm } from './RequestForm';
import { SidePanel } from './SidePanel';

const KO = '/ko-KR/api-diff/';
const noop = () => {};

/** Dotted paths of all texts below a resource. */
const keysOf = (value: object, prefix = ''): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`]
  );

afterEach(() => vi.useRealTimers());

it('has every text in all five languages', () => {
  const expected = keysOf(I18N['en-US'].tool.apiDiff).sort();
  expect(Object.keys(I18N)).toHaveLength(5);
  for (const [locale, resource] of Object.entries(I18N)) {
    expect([locale, keysOf(resource.tool.apiDiff).sort()]).toEqual([locale, expected]);
  }
});

describe('Korean page', () => {
  it('names the parameter and header fields', () => {
    renderApp(
      <RequestForm
        state={DEFAULT_STATE}
        onChange={noop}
        showsMissing={false}
        isRunning={false}
        onRun={noop}
        onStop={noop}
        domainARef={null}
        domainBRef={null}
        pathRef={null}
      >
        {null}
      </RequestForm>,
      KO
    );
    expect(screen.getByPlaceholderText('파라미터')).toBeTruthy();
    expect(screen.getByPlaceholderText('헤더')).toBeTruthy();
    expect(screen.getAllByPlaceholderText('값')).toHaveLength(2);
  });

  it('marks a missing value in the result table', () => {
    renderApp(
      <DifferenceTable
        differences={[
          { path: 'a', textB: '1' },
          { path: 'b', textA: '1' },
        ]}
      />,
      KO
    );
    expect(screen.getAllByText('없음')).toHaveLength(2);
  });

  const panel = (activeTab: ResponseTab, response: Partial<ResponseSide> = {}) =>
    renderApp(
      <SidePanel
        side="A"
        domain=""
        curl=""
        response={{
          ok: true,
          status: 204,
          elapsedMs: 1,
          sizeBytes: null,
          headers: {},
          rawBody: null,
          ...response,
        }}
        formatted={null}
        isLoading={false}
        activeTab={activeTab}
        onTabChange={noop}
      />,
      KO
    );

  it('names the tabs and empty contents of a response', () => {
    const { unmount } = panel('headers');
    for (const name of ['바디', '헤더', 'Raw', 'Curl']) {
      expect(screen.getByRole('tab', { name })).toBeTruthy();
    }
    expect(screen.getByText('헤더 없음')).toBeTruthy();
    unmount();
    panel('raw');
    expect(screen.getByText('바디 없음')).toBeTruthy();
  });

  it('names a failed request', () => {
    panel('headers', { status: null, error: { code: 'NETWORK_ERROR' } });
    expect(screen.getByText('오류')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('네트워크 오류');
  });

  it('names the columns of the response headers', () => {
    panel('headers', { headers: { 'x-id': '7' } });
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['헤더', '값']);
  });

  it('shows the age and the delete button of history items', () => {
    const now = new Date('2026-03-10T12:00:00Z').getTime();
    vi.useFakeTimers({ now, toFake: ['Date'] });
    const ages = { now: 0, minutes: 5 * 60_000, hours: 3 * 3_600_000, days: 3 * 86_400_000 };
    renderApp(
      <HistorySidebar
        isOpen
        onSelect={noop}
        onDelete={noop}
        onClearAll={noop}
        onToggle={noop}
        items={Object.entries(ages).map(([id, age]) => ({
          id,
          name: `GET /${id}`,
          ts: now - age,
          share: id,
        }))}
      />,
      KO
    );
    for (const text of ['지금', '5분 전', '3시간 전', '3일 전']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getAllByTitle('삭제')).toHaveLength(4);
  });
});
