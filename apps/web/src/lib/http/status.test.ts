import { describe, expect, it } from 'vitest';
import { formatStatus, getStatusTone } from './status';

describe('getStatusTone', () => {
  it.each([
    [101, 'neutral'],
    [200, 'success'],
    [299, 'success'],
    [301, 'info'],
    [404, 'warning'],
    [499, 'warning'],
    [500, 'danger'],
    [503, 'danger'],
  ])('shows status %i as %s', (status, tone) => {
    expect(getStatusTone(status)).toBe(tone);
  });
});

describe('formatStatus', () => {
  it('prefers the text sent by the server', () => {
    expect(formatStatus(200, 'Fine')).toBe('200 Fine');
  });

  it('adds the standard text when the server sends none', () => {
    expect(formatStatus(404)).toBe('404 Not Found');
    expect(formatStatus(204, '  ')).toBe('204 No Content');
  });

  it('shows only the number of an unknown status', () => {
    expect(formatStatus(799)).toBe('799');
  });
});
