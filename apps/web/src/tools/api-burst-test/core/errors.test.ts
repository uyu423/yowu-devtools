import { describe, expect, it } from 'vitest';
import {
  classifyError,
  classifyHttpStatus,
  createEmptyErrorBreakdown,
  getErrorDisplayMessage,
  getErrorRate,
  getTotalErrors,
  incrementErrorCount,
  isLikelyCorsError,
  type BurstErrorType,
} from './errors';

describe('classifyError', () => {
  it('reports any error as aborted when the run was cancelled', () => {
    const error = new TypeError('Failed to fetch');
    expect(classifyError(error, true)).toMatchObject({ type: 'aborted', originalError: error });
    expect(classifyError('stopped', true).originalError).toBeUndefined();
  });

  it.each<[string, unknown, BurstErrorType]>([
    ['an AbortError', new DOMException('x', 'AbortError'), 'aborted'],
    ['a TimeoutError', new DOMException('x', 'TimeoutError'), 'timeout'],
    ['the Chrome fetch failure', new TypeError('Failed to fetch'), 'cors'],
    ['the Firefox fetch failure', new TypeError('NetworkError when attempting to fetch resource.'), 'cors'],
    ['a CORS message', new TypeError('Blocked by CORS policy'), 'cors'],
    ['a refused connection', new TypeError('Connection refused'), 'network'],
    ['a DNS failure', new TypeError('DNS lookup failed'), 'network'],
    ['an unknown TypeError', new TypeError('Load failed'), 'cors'],
    ['a timeout message', new Error('Gateway Timeout reached'), 'timeout'],
    ['an abort message', new Error('Aborted by peer'), 'aborted'],
    ['any other error', new Error('Socket closed'), 'network'],
    ['a thrown string', 'boom', 'network'],
  ])('classifies %s', (_name, error, type) => {
    expect(classifyError(error).type).toBe(type);
  });

  it('keeps the original message when there is one', () => {
    expect(classifyError(new Error('Socket closed')).message).toBe('Socket closed');
    expect(classifyError(new TypeError('Load failed')).message).toBe('Load failed');
    expect(classifyError(404).message).toBe('404');
    expect(classifyError(new TypeError('')).message).toMatch(/CORS/);
  });
});

it.each([
  [200, null],
  [304, null],
  [399, null],
  [400, 'http4xx'],
  [499, 'http4xx'],
  [500, 'http5xx'],
  [599, 'http5xx'],
])('classifies HTTP status %i as %s', (status, type) => {
  expect(classifyHttpStatus(status)).toBe(type);
});

describe('error breakdown', () => {
  it('counts one error without changing the previous breakdown', () => {
    const before = createEmptyErrorBreakdown();
    const after = incrementErrorCount(before, 'cors');
    expect(after.cors).toBe(1);
    expect(getTotalErrors(before)).toBe(0);
    expect(getTotalErrors(after)).toBe(1);
  });

  it('adds up every category and gives the rate in percent', () => {
    const errors = { timeout: 1, cors: 2, network: 4, aborted: 8, http4xx: 16, http5xx: 32 };
    expect(getTotalErrors(errors)).toBe(63);
    expect(getErrorRate(errors, 252)).toBe(25);
    expect(getErrorRate(errors, 0)).toBe(0);
  });
});

it.each<[BurstErrorType, RegExp]>([
  ['timeout', /timed out/],
  ['cors', /CORS/],
  ['network', /Network/],
  ['aborted', /aborted/],
  ['http4xx', /4xx/],
  ['http5xx', /5xx/],
  ['other' as BurstErrorType, /Unknown/],
])('describes a %s error', (type, message) => {
  expect(getErrorDisplayMessage(type)).toMatch(message);
});

it('suspects CORS only for fetch TypeErrors', () => {
  expect(isLikelyCorsError(new TypeError('Failed to fetch'))).toBe(true);
  expect(isLikelyCorsError(new TypeError('cross-origin request blocked'))).toBe(true);
  expect(isLikelyCorsError(new TypeError('x is not a function'))).toBe(false);
  expect(isLikelyCorsError(new Error('Failed to fetch'))).toBe(false);
});
