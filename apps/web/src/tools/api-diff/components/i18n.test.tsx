import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18N } from '@/i18n';
import { renderApp } from '@/test/renderApp';
import type { ResponseTab } from '../types';
import { HistorySidebar, KeyValueEditor, ResultBanner, SidePanel, TopSharedPanel } from '.';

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
  it('names the buttons and fields of the key-value editor', () => {
    renderApp(<KeyValueEditor items={[{ id: '1', key: '', value: '' }]} onChange={noop} />, KO);
    expect(screen.getByPlaceholderText('키')).toBeTruthy();
    expect(screen.getByPlaceholderText('값')).toBeTruthy();
    expect(screen.getByTitle('삭제')).toBeTruthy();
    expect(screen.getByRole('button', { name: '추가' })).toBeTruthy();
  });

  it('names the parameter and header fields', () => {
    const row = [{ id: '1', key: '', value: '' }];
    renderApp(
      <TopSharedPanel
        domainA=""
        domainB=""
        method="GET"
        path="/"
        params={row}
        headers={row}
        body=""
        isExecuting={false}
        includeCookies={false}
        presets={[]}
        extensionStatus="not-installed"
        onDomainAChange={noop}
        onDomainBChange={noop}
        onMethodChange={noop}
        onPathChange={noop}
        onParamsChange={noop}
        onHeadersChange={noop}
        onBodyChange={noop}
        onExecute={noop}
        onIncludeCookiesChange={noop}
        onAddPreset={vi.fn()}
        onRemovePreset={noop}
        onClearAllPresets={noop}
        onExportPresets={noop}
        onImportPresets={vi.fn()}
        onCheckExtension={noop}
      />,
      KO
    );
    expect(screen.getByPlaceholderText('파라미터')).toBeTruthy();
    expect(screen.getByPlaceholderText('헤더')).toBeTruthy();
    expect(screen.getAllByPlaceholderText('값')).toHaveLength(2);
  });

  it('marks a missing value in the result table', () => {
    renderApp(
      <ResultBanner
        hasResponses
        comparison={{
          isSame: false,
          statusSame: true,
          bodySame: false,
          statusA: 200,
          statusB: 200,
          differentFields: [
            { path: 'a', valueA: undefined, valueB: 1 },
            { path: 'b', valueA: 1, valueB: undefined },
          ],
        }}
      />,
      KO
    );
    expect(screen.getAllByText('없음')).toHaveLength(2);
  });

  const panel = (activeTab: ResponseTab, headers: Record<string, string> = {}) =>
    renderApp(
      <SidePanel
        side="A"
        domain=""
        response={{ ok: false, status: null, elapsedMs: 1, sizeBytes: null, headers, rawBody: null }}
        activeTab={activeTab}
        onTabChange={noop}
        method="GET"
        path="/"
        params={[]}
        headers={[]}
        body=""
      />,
      KO
    );

  it('names the tabs, the failed status and empty contents of a response', () => {
    const { unmount } = panel('headers');
    for (const name of ['바디', '헤더', 'Raw', 'Curl']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(screen.getByText('오류')).toBeTruthy();
    expect(screen.getByText('헤더 없음')).toBeTruthy();
    unmount();
    panel('raw');
    expect(screen.getByText('바디 없음')).toBeTruthy();
  });

  it('names the columns of the response headers', () => {
    panel('headers', { 'x-id': '7' });
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['헤더', '값']);
  });

  it('shows the age and the delete button of history items', () => {
    const now = new Date('2026-03-10T12:00:00Z').getTime();
    vi.useFakeTimers({ now, toFake: ['Date'] });
    const ages = { now: 0, minutes: 5 * 60_000, hours: 3 * 3_600_000, days: 2 * 86_400_000 };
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
    for (const text of ['방금 전', '5분 전', '3시간 전', '2일 전']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getAllByTitle('삭제')).toHaveLength(4);
  });
});
