import { screen, within } from '@testing-library/react';
import { toast } from 'sonner';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseCurl } from '@/lib/curl/parseCurl';
import type { CurlBody } from '@/lib/curl/types';
import { renderApp } from '@/test/renderApp';
import {
  BodyPanel,
  CookiesPanel,
  HeadersPanel,
  OptionsPanel,
  QueryPanel,
  RequestDetails,
} from './RequestDetails';
import { RequestSummary } from './RequestSummary';

const JSON_VALUE = '{"a":[1]}';
const row = (name: RegExp) => screen.getByRole('row', { name });
const cells = (name: RegExp) =>
  within(row(name))
    .getAllByRole('cell')
    .slice(0, 2)
    .map((cell) => cell.textContent);
const clipboard = () => navigator.clipboard.readText();
const button = (name: string) => screen.getByRole('button', { name });

/** Renders a panel and expects the JSON button in the row to open the viewer. */
async function expectJsonViewer(ui: ReactElement, name: RegExp) {
  const { user, location, unmount } = renderApp(ui, '/ko-KR/curl/');
  await user.click(within(row(name)).getByRole('button', { name: 'JSON Viewer에서 열기' }));
  expect(location().pathname).toBe('/ko-KR/json/');
  expect(location().state).toMatchObject({ tool: 'json', input: JSON_VALUE });
  unmount();
}

beforeEach(() => {
  vi.spyOn(toast, 'success');
});

describe('RequestSummary', () => {
  const { request } = parseCurl("curl -X PUT 'https://a.dev/%ED%95%9C'");

  it('shows and copies the method and the original URL', async () => {
    const { user } = renderApp(<RequestSummary request={request} isDecoded={false} />);
    expect(screen.getByText('https://a.dev/%ED%95%9C')).toBeTruthy();
    await user.click(button('Copy Method'));
    expect(await clipboard()).toBe('PUT');
    expect(toast.success).toHaveBeenLastCalledWith('Method copied to clipboard!');
    await user.click(button('Copy URL'));
    expect(await clipboard()).toBe('https://a.dev/%ED%95%9C');
    expect(toast.success).toHaveBeenLastCalledWith('URL copied to clipboard!');
  });

  it('shows and copies a readable URL when decoding is on', async () => {
    const { user } = renderApp(<RequestSummary request={request} isDecoded />);
    expect(screen.getByText('https://a.dev/한')).toBeTruthy();
    await user.click(button('Copy URL'));
    expect(await clipboard()).toBe('https://a.dev/한');
  });
});

describe('QueryPanel', () => {
  const params = [
    { key: 'q', value: 'x', enabled: true },
    { key: 'off', value: '1', enabled: false },
    { key: 'page', value: '2', enabled: true },
    { key: 'json', value: JSON_VALUE, enabled: true },
  ];

  it('counts the parameters and marks disabled ones', () => {
    renderApp(<QueryPanel params={params} />);
    expect(screen.getByRole('heading', { name: 'Query Parameters' })).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(cells(/^q /)).toEqual(['q', 'x']);
    expect(cells(/^off/)).toEqual(['offdisabled', '1']);
  });

  it('copies one parameter, or all enabled ones as a query string', async () => {
    const { user } = renderApp(<QueryPanel params={params.slice(0, 3)} />);
    await user.click(button('Copy q'));
    expect(await clipboard()).toBe('q=x');
    expect(toast.success).toHaveBeenLastCalledWith('Parameter "q" copied to clipboard!');
    await user.click(button('Copy all parameters'));
    expect(await clipboard()).toBe('q=x&page=2');
  });

  it('decodes a parameter of the command only once for display and copy', async () => {
    const { request } = parseCurl("curl 'https://a.dev/?%EC%9D%B4%EB%A6%84=a%20b&rate=100%2525'");
    const { user } = renderApp(<QueryPanel params={request.query} />);
    expect(cells(/^이름/)).toEqual(['이름', 'a b']);
    expect(cells(/^rate/)).toEqual(['rate', '100%25']);
    await user.click(button('Copy 이름'));
    expect(await clipboard()).toBe('이름=a b');
    await user.click(button('Copy rate'));
    expect(await clipboard()).toBe('rate=100%25');
  });

  it('copies all parameters as a query string that parses back to the same values', async () => {
    const { request } = parseCurl("curl 'https://a.dev/?q=a%26b%3Dc&x%26y=1&rate=100%25&s=a%20b'");
    const { user } = renderApp(<QueryPanel params={request.query} />);
    await user.click(button('Copy all parameters'));
    expect(await clipboard()).toBe('q=a%26b%3Dc&x%26y=1&rate=100%25&s=a%20b');
  });

  it('opens a JSON value in the JSON viewer', async () => {
    await expectJsonViewer(<QueryPanel params={params} />, /^json/);
  });
});

describe('HeadersPanel', () => {
  const headers = [
    { key: 'Accept', value: '*/*', enabled: true },
    { key: 'X-Off', value: '1', enabled: false },
    { key: 'X-Meta', value: JSON_VALUE, enabled: true },
    { key: 'X-Broken', value: '{oops}', enabled: true },
  ];

  it('recognises valid JSON only and marks disabled headers', () => {
    renderApp(<HeadersPanel headers={headers} />);
    const jsonButton = (name: RegExp) =>
      within(row(name)).queryByRole('button', { name: 'Open in JSON Viewer' });
    expect(jsonButton(/^X-Meta/)).toBeTruthy();
    expect(jsonButton(/^X-Broken/)).toBeNull();
    expect(cells(/^X-Off/)[0]).toBe('X-Offdisabled');
  });

  it('copies one header, or all enabled ones line by line', async () => {
    const { user } = renderApp(<HeadersPanel headers={headers} />);
    await user.click(button('Copy Accept'));
    expect(await clipboard()).toBe('Accept: */*');
    expect(toast.success).toHaveBeenLastCalledWith('Header "Accept" copied to clipboard!');
    await user.click(button('Copy all headers'));
    expect(await clipboard()).toBe(`Accept: */*\nX-Meta: ${JSON_VALUE}\nX-Broken: {oops}`);
  });
});

describe('CookiesPanel', () => {
  const cookies = {
    raw: `sid=abc; flag; meta=${JSON_VALUE}`,
    items: [
      { key: 'sid', value: 'abc' },
      { key: 'flag', value: '' },
      { key: 'meta', value: JSON_VALUE },
    ],
  };

  it('counts the characters in the language of the page', () => {
    renderApp(<CookiesPanel cookies={{ raw: 'sid=abc', items: [] }} />, '/ko-KR/curl/');
    expect(screen.getByText('7자')).toBeTruthy();
  });

  it('lists cookies and reveals the raw header on demand', async () => {
    const { user } = renderApp(<CookiesPanel cookies={cookies} />);
    expect(cells(/^sid/)).toEqual(['sid', 'abc']);
    expect(cells(/^flag/)).toEqual(['flag', '(empty)']);
    expect(screen.getByText(`${cookies.raw.length} chars`)).toBeTruthy();
    expect(screen.queryByText(cookies.raw)).toBeNull();
    await user.click(screen.getByRole('button', { name: /Raw/ }));
    expect(screen.getByText(cookies.raw)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Raw/ }));
    expect(screen.queryByText(cookies.raw)).toBeNull();
  });

  it('copies one cookie or the raw header', async () => {
    const { user } = renderApp(<CookiesPanel cookies={cookies} />);
    await user.click(button('Copy sid'));
    expect(await clipboard()).toBe('sid=abc');
    expect(toast.success).toHaveBeenLastCalledWith('Cookie "sid" copied to clipboard!');
    await user.click(button('Copy all cookies'));
    expect(await clipboard()).toBe(cookies.raw);
  });
});

describe('BodyPanel', () => {
  it.each<CurlBody>([{ kind: 'urlencoded' }, { kind: 'multipart' }])(
    'renders nothing for a body with nothing to show: $kind',
    (body) => {
      renderApp(<BodyPanel body={body} />);
      expect(screen.queryByText(/Body/)).toBeNull();
    }
  );

  it('copies a JSON body and opens it in the JSON viewer', async () => {
    const { user, location } = renderApp(<BodyPanel body={{ kind: 'json', text: JSON_VALUE }} />);
    expect(screen.getByText('Body (json)')).toBeTruthy();
    expect(screen.getByText(JSON_VALUE)).toBeTruthy();
    await user.click(button('Copy body'));
    expect(await clipboard()).toBe(JSON_VALUE);
    await user.click(button('Open in JSON Viewer'));
    expect(location().pathname).toBe('/json/');
    expect(location().state).toMatchObject({ tool: 'json', input: JSON_VALUE });
  });

  it('offers the JSON viewer for a text body only when it is JSON', () => {
    const { unmount } = renderApp(<BodyPanel body={{ kind: 'text', text: '[1]' }} />);
    expect(button('Open in JSON Viewer')).toBeTruthy();
    unmount();
    renderApp(<BodyPanel body={{ kind: 'text', text: 'hello' }} />);
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open in JSON Viewer' })).toBeNull();
  });

  it('copies nothing from an empty body', async () => {
    const { user } = renderApp(<BodyPanel body={{ kind: 'text', text: '' }} />);
    await user.click(button('Copy body'));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('lists and copies URL-encoded fields', async () => {
    const body: CurlBody = {
      kind: 'urlencoded',
      urlencodedItems: [
        { key: 'name', value: 'Kim Lee' },
        { key: 'note', value: '' },
        { key: 'meta', value: JSON_VALUE },
      ],
    };
    const { user, unmount } = renderApp(<BodyPanel body={body} />);
    expect(screen.getByText('Body (urlencoded)')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(cells(/^name/)).toEqual(['name', 'Kim Lee']);
    expect(cells(/^note/)).toEqual(['note', '(empty)']);
    await user.click(button('Copy name'));
    expect(await clipboard()).toBe('name=Kim Lee');
    expect(toast.success).toHaveBeenLastCalledWith('Field "name" copied to clipboard!');
    unmount();
    await expectJsonViewer(<BodyPanel body={body} />, /^meta/);
  });

  it('lists multipart fields, and files as unsupported without a copy button', async () => {
    const body: CurlBody = {
      kind: 'multipart',
      multipartItems: [
        { kind: 'field', key: 'name', value: 'Kim' },
        { kind: 'field', key: 'note', value: '' },
        { kind: 'file', key: 'photo', path: '/tmp/a.png', note: 'unsupported-file-path' },
      ],
    };
    const { user } = renderApp(<BodyPanel body={body} />);
    expect(cells(/^name/)).toEqual(['name', 'Kim']);
    expect(cells(/^photo/)).toEqual([
      'photoFile',
      '@/tmp/a.png (unsupported - select file in API Tester)',
    ]);
    expect(within(row(/^photo/)).queryByRole('button')).toBeNull();
    await user.click(button('Copy note'));
    expect(await clipboard()).toBe('note=');
  });
});

describe('OptionsPanel', () => {
  it('renders nothing when no option is set', () => {
    renderApp(<OptionsPanel options={{ followRedirects: false }} />);
    expect(screen.queryByText('cURL Options')).toBeNull();
  });

  it('names the options in use and never shows the password', () => {
    const { container } = renderApp(
      <OptionsPanel
        options={{
          followRedirects: true,
          insecureTLS: true,
          compressed: true,
          basicAuth: { user: 'kim', password: 'hunter2' },
        }}
      />
    );
    for (const text of ['-L', '-k', '--compressed', 'Compressed', '-u', 'Basic Auth: kim']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(container.textContent).not.toContain('hunter2');
  });

  it('explains --compressed in the language of the page', () => {
    renderApp(<OptionsPanel options={{ compressed: true }} />, '/ko-KR/curl/');
    expect(screen.getByText('응답 압축')).toBeTruthy();
  });
});

describe('RequestDetails', () => {
  const COMMAND =
    'curl -k -X PROPFIND -b jar.cookie -d @body.json -K curlrc "https://a.dev/$ID"';

  it.each([
    ['', /TLS certificate, so -k has no effect/, /method PROPFIND and uses GET/],
    ['/ko-KR', /-k가 적용되지 않습니다/, /PROPFIND 메서드를 지원하지 않아 GET/],
  ])('explains each warning in the language of the page%s', (prefix, tls, method) => {
    renderApp(<RequestDetails result={parseCurl(COMMAND)} />, `${prefix}/curl/`);
    const texts = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(texts).toHaveLength(6);
    for (const pattern of [tls, method, /jar\.cookie/, /@body\.json/, /curlrc/, /a\.dev\/\$ID/]) {
      expect(texts.filter((text) => pattern.test(text!))).toHaveLength(1);
    }
  });

  it('has a heading for each part of the command, and none for the others', () => {
    const { unmount } = renderApp(
      <RequestDetails
        result={parseCurl(`curl -L 'https://a.dev/?a=1' -H 'X-A: 1' -b 's=1' -d 'b=2'`)}
      />
    );
    const headings = () => screen.queryAllByRole('heading').map((item) => item.textContent);
    expect(headings()).toEqual([
      'Query Parameters',
      'Headers',
      'Cookies',
      'Body (urlencoded)',
      'cURL Options',
    ]);
    unmount();
    renderApp(<RequestDetails result={parseCurl('curl https://a.dev/')} />);
    expect(headings()).toEqual([]);
    expect(screen.queryByText('Warnings')).toBeNull();
  });
});
