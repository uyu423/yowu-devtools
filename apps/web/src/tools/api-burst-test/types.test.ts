import { describe, expect, it } from 'vitest';
import {
  createBurstHeaderItem,
  createBurstParamItem,
  DEFAULT_BURST_STATE,
  detectPreflightTriggers,
  formatBytes,
  formatDuration,
  getConcurrencyWarningThreshold,
  getMaxConcurrency,
  type ApiBurstTestState,
} from './types';

const triggers = (overrides: Partial<ApiBurstTestState>) =>
  detectPreflightTriggers({ ...DEFAULT_BURST_STATE, ...overrides }).map((w) => [w.type, w.header]);
const header = createBurstHeaderItem;

describe('detectPreflightTriggers', () => {
  it('accepts CORS simple requests', () => {
    expect(triggers({})).toEqual([]);
    expect(triggers({
      method: 'POST',
      headers: [header('Accept', '*/*'), header('Content-Type', 'Text/Plain; charset=utf-8')],
      body: { mode: 'json', text: '{}' },
    })).toEqual([]);
    expect(triggers({ method: 'POST', body: { mode: 'form', text: 'a=1' } })).toEqual([]);
  });

  it.each(['PUT', 'DELETE', 'OPTIONS'] as const)('flags the %s method', (method) => {
    expect(triggers({ method })).toEqual([['method', undefined]]);
  });

  it('flags authorization, custom headers and non-simple content types', () => {
    expect(triggers({
      headers: [header('authorization', 'x'), header('X-Key', '1'), header('Content-Type', 'application/json')],
    })).toEqual([
      ['authorization', 'authorization'],
      ['custom-header', 'X-Key'],
      ['content-type', 'Content-Type'],
    ]);
  });

  it('ignores disabled and unnamed headers', () => {
    expect(triggers({ headers: [{ ...header('X-Key', '1'), enabled: false }, header('', '1')] })).toEqual([]);
  });

  it('flags the implicit content type of a JSON body, but not for GET', () => {
    const body = { mode: 'json' as const, text: '{}' };
    expect(triggers({ method: 'POST', body })).toEqual([['content-type', undefined]]);
    expect(triggers({ method: 'GET', body })).toEqual([]);
  });
});

it('creates enabled items with unique ids', () => {
  const [a, b] = [createBurstParamItem('k', 'v'), createBurstParamItem()];
  expect(a).toMatchObject({ key: 'k', value: 'v', enabled: true });
  expect(b).toMatchObject({ key: '', value: '', enabled: true });
  expect(a.id).not.toBe(b.id);
  expect(header()).toMatchObject({ key: '', value: '', enabled: true });
});

it('allows and warns about higher concurrency with HTTP/2', () => {
  expect([getMaxConcurrency(false), getMaxConcurrency(true)]).toEqual([6, 50]);
  expect(getConcurrencyWarningThreshold(false)).toBeLessThan(6);
  expect(getConcurrencyWarningThreshold(true)).toBeGreaterThan(6);
});

it.each([
  [0, '0ms'],
  [12.4, '12ms'],
  [1000, '1.00s'],
  [1234, '1.23s'],
  [60_000, '1m 0.0s'],
  [92_500, '1m 32.5s'],
  // Rounding carries over to the next unit
  [999.6, '1.00s'],
  [59_994, '59.99s'],
  [59_996, '1m 0.0s'],
  [119_990, '2m 0.0s'],
])('formats %d ms as %s', (ms, text) => {
  expect(formatDuration(ms)).toBe(text);
});

it.each([
  [0, '0 B'],
  [0.5, '0.5 B'],
  [1023, '1023 B'],
  [1023.999, '1 KB'],
  [1536, '1.5 KB'],
  [5 * 1024 ** 2, '5 MB'],
  [2.25 * 1024 ** 3, '2.25 GB'],
  [3 * 1024 ** 4, '3072 GB'],
])('formats %d bytes as %s', (bytes, text) => {
  expect(formatBytes(bytes)).toBe(text);
});
