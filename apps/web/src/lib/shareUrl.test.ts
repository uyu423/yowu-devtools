import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import {
  buildShareHash,
  decodeSharePayload,
  measureShareHash,
  readSharePayload,
} from './shareUrl';

const state = { input: '{"이름":"요우 + & = #"}', indent: 2 };

const inlineScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, script]) => script)
  .find((script) => script.includes('sharedPayload'))!;

/** Opens an address the way a browser does: inline script first, then the app */
function open(address: string) {
  history.replaceState(null, '', address);
  new Function(inlineScript)();
  return { hash: location.hash, state: history.state?.usr };
}

describe('share URL', () => {
  const hash = buildShareHash({ v: 1, tool: 'json', state });

  it.each([
    ['fragment', `/json/${hash}`, '/json/'],
    ['query (up to v1.5.2)', `/json/?x=1&d=${hash.slice(3)}`, '/json/?x=1'],
  ])('restores state from the %s and clears the address', (_, url, clean) => {
    const opened = open(url);
    expect(decodeSharePayload(readSharePayload(opened)!, 'json')).toEqual(state);
    expect(location.pathname + location.search + location.hash).toBe(clean);
  });

  it('runs before the ad script', () => {
    expect(html.indexOf(inlineScript)).toBeLessThan(
      html.indexOf('adsbygoogle.js')
    );
  });

  it('leaves ordinary addresses alone', () => {
    const opened = open('/json/?x=1#top');
    expect(readSharePayload(opened)).toBeNull();
    expect(location.search + location.hash).toBe('?x=1#top');
  });

  it('reads a fragment opened within a running page', () => {
    expect(readSharePayload({ hash, state: { tool: 'json' } })).toBeTruthy();
  });

  it('measures a link without building all of a large one', () => {
    const envelope = (input: string) => ({ v: 1 as const, tool: 'json', state: { input } });
    expect(measureShareHash(envelope('short'), 10)).toEqual({
      length: buildShareHash(envelope('short')).length,
      isMinimum: false,
    });
    // Compresses well: the beginning alone does not reach the maximum
    const repeated = envelope('a'.repeat(200_000));
    expect(measureShareHash(repeated, 8000)).toEqual({
      length: buildShareHash(repeated).length,
      isMinimum: false,
    });
    const numbers = envelope(Array.from({ length: 40_000 }, (_, n) => n * 7919).join());
    const { length, isMinimum } = measureShareHash(numbers, 8000);
    expect(isMinimum).toBe(true);
    expect(length).toBeGreaterThan(8000);
    expect(length).toBeLessThan(buildShareHash(numbers).length);
  });

  it('rejects broken payloads and payloads of another tool', () => {
    const payload = buildShareHash({ tool: 'yaml', state }).slice(3);
    expect(decodeSharePayload(payload, 'json')).toBeNull();
    expect(decodeSharePayload('%%%', 'json')).toBeNull();
    expect(decodeSharePayload('N4Ig', 'json')).toBeNull();
  });
});
