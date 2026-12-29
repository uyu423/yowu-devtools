import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { renderApp } from '@/test/renderApp';
import { fetchSiteFile } from '@/test/sitePages';
import { ToolInfoSection } from './ToolInfoSection';

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const requested = () => fetchMock.mock.calls.map(([url]) => url);
const main = () => screen.getByRole('main');

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(fetchSiteFile);
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('ToolInfoSection', () => {
  it('shows features and related tools in the language of the page', async () => {
    renderApp(<ToolInfoSection toolId="url-parser" />, '/ko-KR/url-parser/');
    expect(await screen.findByRole('heading', { name: '주요 기능' })).toBeTruthy();
    expect(screen.getByText('쿼리 파라미터 목록')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '관련 도구' })).toBeTruthy();
    expect(
      screen
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual([
      ['URL Encoder', '/ko-KR/url/'],
      ['cURL Parser', '/ko-KR/curl/'],
      ['API Tester', '/ko-KR/api-tester/'],
    ]);
    expect(requested()).toEqual(['/tool-info/ko-KR/url-parser.json']);
  });

  it('keeps its place while the texts load', async () => {
    let answer!: (response: Response) => void;
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderApp(<App />, '/url/');
    const tool = screen.getByRole('heading', { level: 1 }).closest('.min-h-full')!;
    const place = tool.nextElementSibling!;
    expect(place.className).toContain('min-h-80');
    expect(place.textContent).toBe('');

    await act(async () => answer(await fetchSiteFile('/tool-info/en-US/url.json')));
    expect(tool.nextElementSibling).toBe(place);
    expect(within(place as HTMLElement).getByText('Related tools')).toBeTruthy();
  });

  it.each([
    ['is offline', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['gets an error', async () => new Response('{}', { status: 404 })],
    ['gets something else', async () => new Response('<!DOCTYPE html>')],
  ])('leaves no gap when it %s', async (_, answer) => {
    fetchMock.mockImplementation(answer);
    renderApp(
      <main>
        <ToolInfoSection toolId="json" />
      </main>
    );
    expect(main().children).toHaveLength(1);
    await waitFor(() => expect(main().children).toHaveLength(0));
  });

  it('never shows a late answer for the previous tool', async () => {
    const answers = new Map<string, (response: Response) => void>();
    fetchMock.mockImplementation(
      (url) => new Promise((resolve) => answers.set(url, resolve))
    );
    const { user } = renderApp(<App />, '/url/');
    await user.click(
      within(screen.getByRole('navigation')).getByText('Hash Generator')
    );
    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(true);
    const deliver = (file: string) =>
      act(async () => answers.get(file)!(await fetchSiteFile(file)));
    await deliver('/tool-info/en-US/hash.json');
    await deliver('/tool-info/en-US/url.json');
    expect(within(main()).getByText(/^HMAC with a text/)).toBeTruthy();
    expect(within(main()).queryByText('Decode percent-encoded text')).toBeNull();
  });
});

describe('in the app', () => {
  it('opens a related tool at its top, by keyboard and in the same language', async () => {
    const { user, location } = renderApp(<App />, '/es-ES/url/');
    const link = await within(main()).findByRole('link', { name: 'URL Parser' });
    main().scrollTop = 700;
    link.focus();
    await user.keyboard('{Enter}');

    expect(location().pathname).toBe('/es-ES/url-parser/');
    expect(main().scrollTop).toBe(0);
    // The next Tab goes to the start of the tool, not to the end of the page
    expect(document.activeElement).toBe(main());
    expect(
      await within(main()).findByText('Lista de parámetros de consulta')
    ).toBeTruthy();
  });

  it('keeps the position when only the language changes', async () => {
    const { user, location } = renderApp(<App />, '/url/');
    await within(main()).findByText('Related tools');
    main().scrollTop = 700;
    await user.click(screen.getByText('English'));
    await user.click(screen.getByText('日本語'));
    expect(location().pathname).toBe('/ja-JP/url/');
    expect(await within(main()).findByText('関連ツール')).toBeTruthy();
    expect(main().scrollTop).toBe(700);
    expect(requested()).toEqual([
      '/tool-info/en-US/url.json',
      '/tool-info/ja-JP/url.json',
    ]);
  });

  it('is not on the home page', () => {
    renderApp(<App />, '/');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
