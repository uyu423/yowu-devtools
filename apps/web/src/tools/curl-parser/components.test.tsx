import { screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseCurl } from '@/lib/curl/parseCurl';
import { renderApp } from '@/test/renderApp';
import {
  BodyView,
  CookiesView,
  HeadersView,
  OptionsView,
  QueryParamsView,
  RequestSummary,
  WarningsView,
} from './components';

const JSON_VALUE = '{"a":[1]}';
const row = (name: RegExp) => screen.getByRole('row', { name });
const cells = (name: RegExp) =>
  within(row(name))
    .getAllByRole('cell')
    .slice(0, 2)
    .map((cell) => cell.textContent);
const clipboard = () => navigator.clipboard.readText();

/** Renders a view and expects the JSON button in the row to open the viewer. */
async function expectJsonViewer(ui: ReactElement, name: RegExp) {
  const { user, location, unmount } = renderApp(ui, '/ko-KR/curl/');
  await user.click(within(row(name)).getAllByRole('button')[1]);
  expect(location().pathname).toBe('/ko-KR/json/');
  expect(location().state).toMatchObject({ tool: 'json', input: JSON_VALUE });
  unmount();
}

beforeEach(() => {
  vi.spyOn(toast, 'success');
});

describe('RequestSummary', () => {
  const result = parseCurl("curl -X PUT 'https://a.dev/%ED%95%9C'");

  it('shows and copies the method and the original URL', async () => {
    const { user } = renderApp(<RequestSummary result={result} />);
    expect(screen.getByText('https://a.dev/%ED%95%9C')).toBeTruthy();
    const [copyMethod, copyUrl] = screen.getAllByTitle('Copy');
    await user.click(copyMethod);
    expect(await clipboard()).toBe('PUT');
    expect(toast.success).toHaveBeenLastCalledWith('Method copied to clipboard!');
    await user.click(copyUrl);
    expect(await clipboard()).toBe('https://a.dev/%ED%95%9C');
    expect(toast.success).toHaveBeenLastCalledWith('URL copied to clipboard!');
  });

  it('shows a readable URL when decoding is on', () => {
    renderApp(<RequestSummary result={result} urlDecoded />);
    expect(screen.getByText('https://a.dev/한')).toBeTruthy();
  });
});

describe('QueryParamsView', () => {
  const params = [
    { key: 'q', value: 'x', enabled: true },
    { key: '', value: '', enabled: true },
    { key: 'off', value: '1', enabled: false },
    { key: 'next', value: 'https://yowu.dev/', enabled: true },
    { key: 'json', value: JSON_VALUE, enabled: true },
  ];

  it('renders nothing without parameters', () => {
    renderApp(<QueryParamsView params={[]} />);
    expect(screen.queryByText(/Query Parameters/)).toBeNull();
  });

  it('marks empty, disabled, link and JSON values', () => {
    renderApp(<QueryParamsView params={params} />);
    expect(screen.getByText(/Query Parameters/).textContent).toBe('Query Parameters (5)');
    expect(cells(/^q /)).toEqual(['q', 'x']);
    expect(cells(/^\(empty\)/)).toEqual(['(empty)', '(empty)']);
    expect(cells(/^off/)).toEqual(['off(disabled)', '1']);
    expect(cells(/^json/)).toEqual(['json', `${JSON_VALUE}(JSON)`]);
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('https://yowu.dev/');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('copies one parameter, or all enabled ones as a query string', async () => {
    const { user } = renderApp(
      <QueryParamsView
        params={[
          { key: 'q', value: 'x', enabled: true },
          { key: 'off', value: '1', enabled: false },
          { key: 'page', value: '2', enabled: true },
        ]}
      />
    );
    await user.click(within(row(/^q /)).getByTitle('Copy'));
    expect(await clipboard()).toBe('q=x');
    expect(toast.success).toHaveBeenLastCalledWith('Parameter "q" copied to clipboard!');
    await user.click(screen.getByTitle('Copy all parameters'));
    expect(await clipboard()).toBe('q=x&page=2');
  });

  it('decodes a parameter of the command only once for display and copy', async () => {
    const { request } = parseCurl("curl 'https://a.dev/?%EC%9D%B4%EB%A6%84=a%20b&rate=100%2525'");
    const { user } = renderApp(<QueryParamsView params={request.query} />);
    expect(cells(/^이름/)).toEqual(['이름', 'a b']);
    expect(cells(/^rate/)).toEqual(['rate', '100%25']);
    await user.click(within(row(/^이름/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('이름=a b');
    await user.click(within(row(/^rate/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('rate=100%25');
  });

  it('copies all parameters as a query string that parses back to the same values', async () => {
    const { request } = parseCurl("curl 'https://a.dev/?q=a%26b%3Dc&x%26y=1&rate=100%25&s=a%20b'");
    const { user } = renderApp(<QueryParamsView params={request.query} />);
    await user.click(screen.getByTitle('Copy all parameters'));
    expect(await clipboard()).toBe('q=a%26b%3Dc&x%26y=1&rate=100%25&s=a%20b');
  });

  it('opens a JSON value in the JSON viewer', async () => {
    await expectJsonViewer(<QueryParamsView params={params} />, /^json/);
  });
});

describe('HeadersView', () => {
  const headers = [
    { key: 'Accept', value: '*/*', enabled: true },
    { key: 'X-Off', value: '1', enabled: false },
    { key: 'X-Meta', value: JSON_VALUE, enabled: true },
    { key: 'X-Broken', value: '{oops}', enabled: true },
  ];

  it('renders nothing without headers', () => {
    renderApp(<HeadersView headers={[]} />);
    expect(screen.queryByText(/Headers/)).toBeNull();
  });

  it('recognises valid JSON only and marks disabled headers', () => {
    renderApp(<HeadersView headers={headers} />);
    expect(cells(/^X-Meta/)[1]).toBe(`${JSON_VALUE}(JSON)`);
    expect(cells(/^X-Broken/)[1]).toBe('{oops}');
    expect(cells(/^X-Off/)[0]).toBe('X-Off(disabled)');
  });

  it('copies one header, or all enabled ones line by line', async () => {
    const { user } = renderApp(<HeadersView headers={headers} />);
    await user.click(within(row(/^Accept/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('Accept: */*');
    expect(toast.success).toHaveBeenLastCalledWith('Header "Accept" copied to clipboard!');
    await user.click(screen.getByTitle('Copy all headers'));
    expect(await clipboard()).toBe(`Accept: */*\nX-Meta: ${JSON_VALUE}\nX-Broken: {oops}`);
  });

  it('opens a JSON value in the JSON viewer', async () => {
    await expectJsonViewer(<HeadersView headers={headers} />, /^X-Meta/);
  });
});

describe('CookiesView', () => {
  const cookies = {
    raw: `sid=abc; flag; meta=${JSON_VALUE}`,
    items: [
      { key: 'sid', value: 'abc' },
      { key: 'flag', value: '' },
      { key: 'meta', value: JSON_VALUE },
    ],
  };

  it('counts the characters in the language of the page', () => {
    renderApp(<CookiesView cookies={{ raw: 'sid=abc', items: [] }} />, '/ko-KR/curl/');
    expect(screen.getByText('(7자)')).toBeTruthy();
  });

  it('lists cookies and reveals the raw header on demand', async () => {
    const { user } = renderApp(<CookiesView cookies={cookies} />);
    expect(cells(/^sid/)).toEqual(['sid', 'abc']);
    expect(cells(/^flag/)).toEqual(['flag', '(empty)']);
    expect(screen.getByText(`(${cookies.raw.length} chars)`)).toBeTruthy();
    expect(screen.queryByText(cookies.raw)).toBeNull();
    await user.click(screen.getByRole('button', { name: /Raw/ }));
    expect(screen.getByText(cookies.raw)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Raw/ }));
    expect(screen.queryByText(cookies.raw)).toBeNull();
  });

  it('copies one cookie or the raw header', async () => {
    const { user } = renderApp(<CookiesView cookies={cookies} />);
    await user.click(within(row(/^sid/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('sid=abc');
    await user.click(screen.getByTitle('Copy all cookies'));
    expect(await clipboard()).toBe(cookies.raw);
  });

  it('opens a JSON value in the JSON viewer', async () => {
    await expectJsonViewer(<CookiesView cookies={cookies} />, /^meta/);
  });
});

describe('BodyView', () => {
  it.each([{ kind: 'none' }, { kind: 'urlencoded' }, { kind: 'binary' }])(
    'renders nothing for a body with nothing to show: $kind',
    (body) => {
      renderApp(<BodyView body={body} />);
      expect(screen.queryByText(/Body/)).toBeNull();
    }
  );

  it('copies a JSON body and opens it in the JSON viewer', async () => {
    const { user, location } = renderApp(<BodyView body={{ kind: 'json', text: JSON_VALUE }} />);
    expect(screen.getByText('Body (json)')).toBeTruthy();
    expect(screen.getByText(JSON_VALUE)).toBeTruthy();
    await user.click(screen.getByTitle('Copy body'));
    expect(await clipboard()).toBe(JSON_VALUE);
    await user.click(screen.getByRole('button', { name: 'Open in JSON Viewer' }));
    expect(location().pathname).toBe('/json/');
    expect(location().state).toMatchObject({ tool: 'json', input: JSON_VALUE });
  });

  it('offers the JSON viewer for a text body only when it is JSON', () => {
    const { unmount } = renderApp(<BodyView body={{ kind: 'text', text: '[1]' }} />);
    expect(screen.getByRole('button', { name: 'Open in JSON Viewer' })).toBeTruthy();
    unmount();
    renderApp(<BodyView body={{ kind: 'text', text: 'hello' }} />);
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open in JSON Viewer' })).toBeNull();
  });

  it('copies nothing from an empty body', async () => {
    const { user } = renderApp(<BodyView body={{ kind: 'text', text: '' }} />);
    await user.click(screen.getByTitle('Copy body'));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('lists and copies URL-encoded fields', async () => {
    const body = {
      kind: 'urlencoded',
      urlencodedItems: [
        { key: 'name', value: 'Kim Lee' },
        { key: 'note', value: '' },
        { key: 'meta', value: JSON_VALUE },
      ],
    };
    const { user, unmount } = renderApp(<BodyView body={body} />);
    expect(screen.getByText('Body (urlencoded) (3)')).toBeTruthy();
    expect(cells(/^name/)).toEqual(['name', 'Kim Lee']);
    expect(cells(/^note/)).toEqual(['note', '(empty)']);
    await user.click(within(row(/^name/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('name=Kim Lee');
    expect(toast.success).toHaveBeenLastCalledWith('Field "name" copied to clipboard!');
    unmount();
    await expectJsonViewer(<BodyView body={body} />, /^meta/);
  });

  it('lists multipart fields, and files as unsupported without a copy button', async () => {
    const body = {
      kind: 'multipart',
      multipartItems: [
        { kind: 'field', key: 'name', value: 'Kim' },
        { kind: 'field', key: 'note' },
        { kind: 'field', key: 'meta', value: JSON_VALUE },
        { kind: 'file', key: 'photo', path: '/tmp/a.png' },
      ],
    };
    const { user, unmount } = renderApp(<BodyView body={body} />);
    expect(cells(/^name/)).toEqual(['name', 'Kim']);
    expect(cells(/^note/)).toEqual(['note', '(empty)']);
    expect(cells(/^photo/)).toEqual([
      'photo(File)',
      '@/tmp/a.png (unsupported - select file in API Tester)',
    ]);
    expect(within(row(/^photo/)).queryByRole('button')).toBeNull();
    await user.click(within(row(/^name/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('name=Kim');
    await user.click(within(row(/^note/)).getByTitle('Copy'));
    expect(await clipboard()).toBe('note=');
    unmount();
    await expectJsonViewer(<BodyView body={body} />, /^meta/);
  });
});

describe('OptionsView', () => {
  it('renders nothing when no option is set', () => {
    renderApp(<OptionsView options={{ followRedirects: false }} />);
    expect(screen.queryByText('cURL Options')).toBeNull();
  });

  it('names the options in use and never shows the password', () => {
    const { container } = renderApp(
      <OptionsView
        options={{
          followRedirects: true,
          insecureTLS: true,
          compressed: true,
          basicAuth: { user: 'kim', password: 'hunter2' },
        }}
      />
    );
    for (const text of ['-L:', '-k:', '--compressed:', 'Compressed', '-u:', 'Basic Auth: kim']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(container.textContent).not.toContain('hunter2');
  });

  it('explains --compressed in the language of the page', () => {
    renderApp(<OptionsView options={{ compressed: true }} />, '/ko-KR/curl/');
    expect(screen.getByText('응답 압축')).toBeTruthy();
  });
});

describe('WarningsView', () => {
  it('shows each warning with its code', () => {
    renderApp(<WarningsView warnings={[{ code: 'INSECURE_TLS', message: 'Not supported' }]} />);
    expect(screen.getByText('Warnings (1)')).toBeTruthy();
    expect(screen.getByText('Not supported')).toBeTruthy();
    expect(screen.getByText('Code: INSECURE_TLS')).toBeTruthy();
  });

  it('renders nothing without warnings', () => {
    renderApp(<WarningsView warnings={[]} />);
    expect(screen.queryByText(/Warnings/)).toBeNull();
  });
});
