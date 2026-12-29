import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { classifyError, classifyHttpStatus, type BurstErrorType } from './errors';

const OTHER_ORIGIN = 'https://api.test/items';

describe('classifyError', () => {
  it.each<[string, unknown, BurstErrorType]>([
    ['an AbortError', new DOMException('x', 'AbortError'), 'aborted'],
    ['a TimeoutError', new DOMException('x', 'TimeoutError'), 'timeout'],
    ['another DOMException', new DOMException('x', 'DataError'), 'network'],
    ['the Chrome fetch failure', new TypeError('Failed to fetch'), 'cors'],
    ['the Firefox fetch failure', new TypeError('NetworkError when attempting to fetch resource.'), 'cors'],
    ['the Safari fetch failure', new TypeError('Load failed'), 'cors'],
    ['a TypeError without a message', new TypeError(''), 'cors'],
    ['a timeout of the extension', new HttpError('TIMEOUT', 'x'), 'timeout'],
    ['a request cancelled in the extension', new HttpError('CANCELLED', 'x'), 'aborted'],
    ['a missing permission', new HttpError('PERMISSION_DENIED', 'x'), 'network'],
    ['a code that is not known', new HttpError('NEW_CODE', 'x'), 'network'],
    ['any other error', new Error('Socket closed'), 'network'],
    ['a thrown string', 'boom', 'network'],
  ])('classifies %s', (_name, error, type) => {
    expect(classifyError(error, OTHER_ORIGIN)).toBe(type);
  });

  it('goes by the kind of the error, not by its text', () => {
    expect(classifyError(new Error('timeout, aborted by CORS'), OTHER_ORIGIN)).toBe('network');
    expect(classifyError(new HttpError('TIMEOUT', 'aborted'), OTHER_ORIGIN)).toBe('timeout');
  });

  it('does not blame CORS for requests that it cannot have blocked', () => {
    const failure = new TypeError('Failed to fetch');
    expect(classifyError(failure, '/items')).toBe('network');
    expect(classifyError(failure, OTHER_ORIGIN, { headers: { 'not valid': '1' } })).toBe('network');
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(classifyError(failure, OTHER_ORIGIN)).toBe('network');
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
