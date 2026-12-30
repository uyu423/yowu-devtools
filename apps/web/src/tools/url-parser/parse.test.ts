import { describe, expect, it } from 'vitest';
import { parseQuery } from './parse';

const param = (key: string, decodedValue: string, rawValue = decodedValue, isEncoded = false) => ({
  key,
  rawValue,
  decodedValue,
  isEncoded,
});

describe('parseQuery', () => {
  it('splits a URL into its parts and parameters', () => {
    expect(parseQuery(' https://a.example:8080/p/q?x=1&y=a%20b+c#top ')).toEqual({
      urlInfo: { protocol: 'https', host: 'a.example:8080', path: '/p/q', fragment: 'top' },
      queryString: 'x=1&y=a%20b+c',
      params: [param('x', '1'), param('y', 'a b c', 'a%20b+c', true)],
      problem: null,
    });
  });

  it('reads an address without a protocol as https', () => {
    expect(parseQuery('a.example/p?x=1').urlInfo).toMatchObject({
      protocol: 'https',
      host: 'a.example',
      path: '/p',
    });
  });

  it.each(['x=1&flag', '?x=1&flag', '/path?x=1&flag', '&x=1&&flag'])(
    'reads the parameters of %s',
    (input) => {
      const { params, urlInfo, problem } = parseQuery(input);
      expect(params).toEqual([param('x', '1'), param('flag', '')]);
      expect(urlInfo).toBeNull();
      expect(problem).toBeNull();
    }
  );

  it('keeps a value that cannot be decoded', () => {
    expect(parseQuery('x=%E0%A4%A').params).toEqual([
      param('x', '%E0%A4%A', '%E0%A4%A', true),
    ]);
  });

  it('keeps the parameters of a URL that cannot be read', () => {
    const { params, urlInfo } = parseQuery('http://[?x=1');
    expect(params).toEqual([param('x', '1')]);
    expect(urlInfo).toBeNull();
  });

  it('names the reason if there is nothing to show', () => {
    expect(parseQuery('?').problem).toBe('noQueryStringFound');
    expect(parseQuery('?&&').problem).toBe('noParametersFound');
    expect(parseQuery('  ')).toEqual({ params: [], queryString: '', urlInfo: null, problem: null });
  });

  it('has no problem with a URL without parameters', () => {
    const result = parseQuery('https://a.example/');
    expect(result.params).toEqual([]);
    expect(result.problem).toBeNull();
  });
});
