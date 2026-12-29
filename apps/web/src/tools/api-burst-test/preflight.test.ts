import { describe, expect, it } from 'vitest';
import { createKeyValueItem as header } from '@/lib/http/editableRequest';
import { detectPreflightTriggers } from './preflight';
import { DEFAULT_STATE } from './state';
import type { ApiBurstTestState } from './types';

const triggers = (overrides: Partial<ApiBurstTestState>) =>
  detectPreflightTriggers({ ...DEFAULT_STATE, ...overrides }).map(
    ({ type, header }) => [type, header]
  );

describe('detectPreflightTriggers', () => {
  it('accepts CORS simple requests', () => {
    expect(triggers({})).toEqual([]);
    expect(
      triggers({
        method: 'POST',
        headers: [
          header('Accept', '*/*'),
          header('Content-Type', 'Text/Plain; charset=utf-8'),
        ],
        body: { mode: 'json', text: '{}' },
      })
    ).toEqual([]);
    expect(
      triggers({ method: 'POST', body: { mode: 'form', text: 'a=1' } })
    ).toEqual([]);
  });

  it.each(['PUT', 'DELETE', 'OPTIONS'] as const)(
    'flags the %s method',
    (method) => {
      expect(triggers({ method })).toEqual([['method', undefined]]);
    }
  );

  it('flags authorization, custom headers and non-simple content types', () => {
    expect(
      triggers({
        headers: [
          header('authorization', 'x'),
          header('X-Key', '1'),
          header('Content-Type', 'application/json'),
        ],
      })
    ).toEqual([
      ['authorization', 'authorization'],
      ['custom-header', 'X-Key'],
      ['content-type', 'Content-Type'],
    ]);
  });

  it('ignores disabled and unnamed headers', () => {
    expect(
      triggers({ headers: [header('X-Key', '1', false), header('', '1')] })
    ).toEqual([]);
  });

  it('flags the implicit content type of a JSON body, but not for GET', () => {
    const body = { mode: 'json' as const, text: '{}' };
    expect(triggers({ method: 'POST', body })).toEqual([
      ['content-type', undefined],
    ]);
    expect(triggers({ method: 'GET', body })).toEqual([]);
  });
});
