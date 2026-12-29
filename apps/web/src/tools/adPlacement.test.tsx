import { act, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { I18N } from '@/i18n';
import { toolLoader } from '@/lib/toolLoader';
import '@/test/loadTools';
import { renderApp } from '@/test/renderApp';
import { fetchSiteFile } from '@/test/sitePages';
import { tools } from '@/tools';

/**
 * What must stand above the ad: the place of the result, or the text that stands
 * there before there is one. Keys of the locale files.
 */
const RESULT: Record<string, string> = {
  json: 'tool.json.pasteJsonHint',
  url: 'common.result',
  base64: 'common.result',
  time: 'tool.time.basicFormats',
  yaml: 'tool.yaml.jsonOutput',
  diff: 'tool.diff.diffResult',
  cron: 'tool.cron.humanReadable',
  'jwt-decoder': 'tool.jwtDecoder.enterTokenToDecode',
  'jwt-encoder': 'tool.jwtEncoder.encodedJwtToken',
  hash: 'tool.hash.hashResult',
  uuid: 'tool.uuid.copyAll',
  password: 'tool.password.generatedPasswords',
  'url-parser': 'tool.urlParser.emptyState',
  regex: 'tool.regex.noMatches',
  'string-length': 'tool.stringLength.statistics',
  'curl-parser': 'tool.curl.emptyState',
  'api-tester': 'tool.apiTester.sendRequestToSee',
  'api-diff': 'tool.apiDiff.noResponseYet',
  'api-burst-test': 'tool.apiBurstTest.emptyState',
  'image-studio': 'sidebar.reportBug',
  'video-studio': 'sidebar.reportBug',
  sql: 'common.result',
  'properties-yaml': 'tool.propertiesYaml.yamlOutput',
};

const textOf = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (texts, part) => (texts as Record<string, unknown>)[part],
      I18N['en-US']
    ) as string;

const requests: object[] = [];

beforeEach(() => {
  requests.length = 0;
  vi.stubGlobal('adsbygoogle', requests);
  vi.stubGlobal('fetch', vi.fn(fetchSiteFile));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no canvas; Image Studio asks it for the supported formats
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
    'data:image/png;base64,'
  );
});

describe('the ad of a tool page', () => {
  it('has a rule for every tool', () => {
    expect(Object.keys(RESULT).sort()).toEqual(tools.map(({ id }) => id).sort());
  });

  it.each(tools.map(({ id, path }) => [id, path]))(
    'stands once below the result of %s',
    async (id, path) => {
      vi.stubGlobal('location', {
        hostname: 'tools.yowu.dev',
        host: 'tools.yowu.dev',
        origin: 'https://tools.yowu.dev',
        href: `https://tools.yowu.dev${path}/`,
        pathname: `${path}/`,
        protocol: 'https:',
        search: '',
        hash: '',
      });
      const { Component } = toolLoader.get(id as never)!;
      const { container } = renderApp(<Component />, `${path}/`);
      await act(async () => {});

      const ads = container.querySelectorAll('ins.adsbygoogle');
      expect(ads).toHaveLength(1);
      expect(requests).toHaveLength(1);

      const result = textOf(RESULT[id]);
      const places = [...container.querySelectorAll('*')].filter(
        (el) =>
          el.getAttribute('aria-label') === result ||
          [...el.childNodes].some(
            (node) =>
              node.nodeType === Node.TEXT_NODE &&
              node.textContent!.trim() === result
          )
      );
      expect(places.length, `"${result}"`).toBeGreaterThan(0);
      for (const place of places) {
        expect(
          place.compareDocumentPosition(ads[0]) &
            Node.DOCUMENT_POSITION_FOLLOWING,
          `"${result}"`
        ).toBeTruthy();
      }

      // Typing neither replaces the ad nor asks for another one
      const field = container.querySelector<HTMLInputElement>(
        'input[type=text], input[type=number], input:not([type])'
      );
      if (field) {
        fireEvent.change(field, { target: { value: '12' } });
        await act(async () => {});
      }
      expect(container.querySelector('ins.adsbygoogle')).toBe(ads[0]);
      expect(requests).toHaveLength(1);
    }
  );

  it('is missing on the home page', () => {
    renderApp(<App />, '/');
    expect(document.querySelector('h1')).not.toBeNull();
    expect(document.querySelector('ins, .group\\/ad')).toBeNull();
  });
});
