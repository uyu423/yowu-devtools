import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { timeTool } from '.';

const epochInput = () =>
  screen.getByPlaceholderText<HTMLInputElement>('e.g. 1704067200000');
const isoInput = () =>
  screen.getByPlaceholderText<HTMLInputElement>('e.g. 2024-01-01T00:00:00.000Z');
const typeEpoch = (value: string) => fireEvent.change(epochInput(), { target: { value } });
const typeIso = (value: string) => fireEvent.change(isoInput(), { target: { value } });

/** The row of the results table with the given label */
function row(label: string) {
  return screen.getByText(label, { selector: 'span' }).parentElement!.parentElement!;
}
/** The value shown below a label in the results table */
function value(label: string) {
  return screen.getByText(label, { selector: 'span' }).nextElementSibling?.textContent;
}

// Works because Node re-reads TZ whenever it is assigned
const useZone = (zone: string) => vi.stubEnv('TZ', zone);

beforeEach(() => void useZone('Asia/Seoul'));
afterEach(() => void vi.unstubAllEnvs());

describe('epoch input', () => {
  it('shows every format of a millisecond timestamp', () => {
    renderApp(<timeTool.Component />);
    typeEpoch('1700000000123');

    expect(isoInput().value).toBe('2023-11-15T07:13:20.123+09:00');
    expect(value('Local Time')).toBe('2023-11-15 07:13:20.123 +09:00');
    expect(value('UTC')).toBe('2023-11-14T22:13:20.123Z');
    expect(value('Unix (seconds)')).toBe('1700000000');
    expect(value('Unix (milliseconds)')).toBe('1700000000123');
    expect(value('RFC 2822')).toBe('Tue, 14 Nov 2023 22:13:20 GMT');
    expect(value('RFC 3339')).toBe('2023-11-15T07:13:20+09:00');
    expect(value('ISO 8601')).toBe('2023-11-15T07:13:20+09:00');
    expect(value('Human Readable (Global)')).toBe('November 15, 2023, 07:13:20 AM');
    expect(value('Human Readable (Korea)')).toBe('2023년 11월 15일 오전 7시 13분 20초');
    expect(value('Day of Week')).toBe('Wednesday, November 15, 2023');
    expect(value('US Eastern (EST)')).toBe('2023-11-14 17:13:20 EST');
    expect(value('US Pacific (PST)')).toBe('2023-11-14 14:13:20 PST');
    expect(value('UK (GMT)')).toBe('2023-11-14 22:13:20 GMT');
    expect(value('Korea/Japan (GMT+9)')).toBe('2023-11-15 07:13:20 GMT+9');
    expect(value('China (GMT+8)')).toBe('2023-11-15 06:13:20 GMT+8');
  });

  it('labels the zones with their summer names in July', () => {
    renderApp(<timeTool.Component />);
    typeEpoch(String(Date.UTC(2024, 6, 1, 12)));
    expect(value('US Eastern (EDT)')).toBe('2024-07-01 08:00:00 EDT');
    expect(value('US Pacific (PDT)')).toBe('2024-07-01 05:00:00 PDT');
    expect(value('UK (GMT+1)')).toBe('2024-07-01 13:00:00 GMT+1');
  });

  it.each([
    ['-1', '1969-12-31T23:59:59.999Z', '-1'],
    ['0', '1970-01-01T00:00:00.000Z', '0'],
    ['-86400000', '1969-12-31T00:00:00.000Z', '-86400'],
  ])('converts the timestamp %s around 1970', (input, utc, seconds) => {
    renderApp(<timeTool.Component />);
    typeEpoch(input);
    expect(value('UTC')).toBe(utc);
    expect(value('Unix (seconds)')).toBe(seconds);
  });

  it.each([
    ['1700000000', '2023-11-14T22:13:20.000Z'],
    ['1700000000.5', '2023-11-14T22:13:20.500Z'],
    ['-1.5', '1969-12-31T23:59:58.500Z'],
    [' 60 ', '1970-01-01T00:01:00.000Z'],
  ])('reads %j as seconds when that unit is selected', async (input, utc) => {
    const { user } = renderApp(<timeTool.Component />);
    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    typeEpoch(input);
    expect(value('UTC')).toBe(utc);
  });

  it('reinterprets the number when the unit changes', async () => {
    const { user } = renderApp(<timeTool.Component />);
    typeEpoch('1700000000');
    expect(value('UTC')).toBe('1970-01-20T16:13:20.000Z');

    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    expect(epochInput().value).toBe('1700000000');
    expect(isoInput().value).toBe('2023-11-15T07:13:20+09:00');

    await user.click(screen.getByRole('radio', { name: /^milliseconds/ }));
    expect(value('UTC')).toBe('1970-01-20T16:13:20.000Z');
  });

  it.each([
    ['12abc', 'Please enter a numeric value.'],
    ['1e3', 'Please enter a numeric value.'],
    ['9'.repeat(400), 'Number is out of range.'],
    // one millisecond past the largest date JavaScript can represent
    ['8640000000000001', 'Epoch value is invalid.'],
  ])('explains why %s is rejected', (input, message) => {
    renderApp(<timeTool.Component />);
    typeEpoch(input);
    expect(screen.getByText('Epoch input error')).toBeTruthy();
    expect(screen.getByText(message)).toBeTruthy();

    typeEpoch('0');
    expect(screen.queryByText('Epoch input error')).toBeNull();
    expect(isoInput().value).toBe('1970-01-01T09:00:00+09:00');
  });
});

describe('range and precision', () => {
  it.each(['Asia/Seoul', 'America/New_York', 'UTC'])(
    'shows the first and last representable instants in %s',
    (zone) => {
      useZone(zone);
      renderApp(<timeTool.Component />);
      for (const [epoch, utc] of [
        ['8640000000000000', '+275760-09-13T00:00:00.000Z'],
        ['-8640000000000000', '-271821-04-20T00:00:00.000Z'],
      ]) {
        typeEpoch(epoch);
        expect(value('UTC')).toBe(utc);
        expect(value('Unix (milliseconds)')).toBe(epoch);
        expect(screen.queryByText('Epoch input error')).toBeNull();
      }
    }
  );

  it('shows the last representable instant in every zone', () => {
    renderApp(<timeTool.Component />);
    typeEpoch('8640000000000000');
    expect(value('Local Time')).toBe('+275760-09-13 09:00:00.000 +09:00');
    // zone names are not defined that far ahead
    expect(value('US Eastern (GMT-4)')).toBe('+275760-09-12 20:00:00 GMT-4');
    expect(value('Korea/Japan (GMT+9)')).toBe('+275760-09-13 09:00:00 GMT+9');
    expect(value('Human Readable (Korea)')).toBe('275760년 9월 13일 오전 9시 0분 0초');
  });

  it.each([
    ['1.001', '1970-01-01T00:00:01.001Z'],
    ['-1.001', '1969-12-31T23:59:58.999Z'],
    ['1700000000.123', '2023-11-14T22:13:20.123Z'],
    // digits below one millisecond are cut, not rounded into the next second
    ['1.9999', '1970-01-01T00:00:01.999Z'],
  ])('reads %s seconds without losing a millisecond', async (input, utc) => {
    const { user } = renderApp(<timeTool.Component />);
    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    typeEpoch(input);
    expect(value('UTC')).toBe(utc);
  });

  it('keeps the milliseconds when the zone is switched in seconds mode', async () => {
    const { user } = renderApp(<timeTool.Component />);
    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    typeIso('2023-11-14T22:13:20.999Z');
    await user.click(screen.getByRole('button', { name: 'UTC' }));
    expect(isoInput().value).toBe('2023-11-14T22:13:20.999Z');
    await user.click(screen.getByRole('button', { name: 'Local' }));
    expect(isoInput().value).toBe('2023-11-15T07:13:20.999+09:00');
    expect(value('Unix (milliseconds)')).toBe('1700000000999');
  });

  // 1900 in Seoul was 8:27:52 ahead of UTC; an ISO offset has whole minutes only
  it('keeps the instant of old dates in local mode', () => {
    renderApp(<timeTool.Component />);
    typeEpoch('-2208988800000');
    expect(value('UTC')).toBe('1900-01-01T00:00:00.000Z');
    expect(value('Unix (milliseconds)')).toBe('-2208988800000');
    expect(isoInput().value).toBe('1900-01-01T08:28:00+08:28');
    expect(value('RFC 3339')).toBe('1900-01-01T08:28:00+08:28');
    expect(value('Local Time')).toBe('1900-01-01 08:27:52.000 +08:27:52');
  });

  it.each([
    ['-63549360000000', '-000044-03-15T00:00:00.000Z', 'March 15, 0045 BC, 12:00:00 AM'],
    ['-62009366400000', '0005-01-01T00:00:00.000Z', 'January 01, 0005, 12:00:00 AM'],
  ])('keeps the year of the ancient timestamp %s', (epoch, utc, human) => {
    useZone('UTC');
    renderApp(<timeTool.Component />);
    typeEpoch(epoch);
    expect(value('UTC')).toBe(utc);
    expect(value('ISO 8601')).toBe(utc.replace('.000', ''));
    expect(value('Human Readable (Global)')).toBe(human);
  });

  it('writes the year before Christ in the weekday and Korean rows', () => {
    renderApp(<timeTool.Component />);
    typeEpoch('-63549360000000');
    expect(value('Day of Week')).toMatch(/, March 15, 0045 BC$/);
    expect(value('Human Readable (Korea)')).toBe('기원전 45년 3월 15일 오전 8시 27분 52초');
  });

  it('writes small years with four digits in RFC 2822', () => {
    renderApp(<timeTool.Component />);
    typeEpoch('-62009366400000');
    expect(value('RFC 2822')).toBe('Sat, 01 Jan 0005 00:00:00 GMT');
    expect(value('Human Readable (Korea)')).toBe('5년 1월 1일 오전 8시 27분 52초');
  });
});

describe('unreadable input', () => {
  it.each([
    ['epoch', () => typeEpoch('12x')],
    ['ISO', () => typeIso('2024-13')],
  ])('empties the table and the other field after a bad %s value', (_label, enter) => {
    renderApp(<timeTool.Component />);
    typeEpoch('0');
    enter();
    expect(value('UTC')).toBe('-');
    expect(value('Unix (milliseconds)')).toBe('-');
    expect([epochInput().value, isoInput().value]).toContain('');
  });

  it.each([
    '2024-02-30',
    '2023-02-29T12:00:00Z',
    '2024-04-31T10:00:00+09:00',
    '2024/02/30',
    '1900-02-29',
    '+002024-02-30',
  ])('rejects the calendar day %s', (input) => {
    renderApp(<timeTool.Component />);
    typeIso(input);
    expect(screen.getByText('ISO 8601 format is invalid.')).toBeTruthy();
    expect(value('UTC')).toBe('-');
  });

  it.each([
    ['2024-02-29T00:00:00Z', '2024-02-29T00:00:00.000Z'],
    ['2000-02-29T00:00:00Z', '2000-02-29T00:00:00.000Z'],
    ['-000004-02-29T00:00:00Z', '-000004-02-29T00:00:00.000Z'],
    ['2024-12-31T24:00:00Z', '2025-01-01T00:00:00.000Z'],
    ['Tue, 14 Nov 2023 22:13:20 GMT', '2023-11-14T22:13:20.000Z'],
  ])('still accepts %s', (input, utc) => {
    renderApp(<timeTool.Component />);
    typeIso(input);
    expect(value('UTC')).toBe(utc);
  });

  it('keeps unreadable ISO text when the unit or the zone changes', async () => {
    const { user } = renderApp(<timeTool.Component />);
    typeIso('2024-13-01');
    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    await user.click(screen.getByRole('button', { name: 'UTC' }));
    expect(isoInput().value).toBe('2024-13-01');
    expect(screen.getByText('ISO input error')).toBeTruthy();
  });

  it('removes the error on reset', async () => {
    const { user } = renderApp(<timeTool.Component />);
    typeEpoch('x');
    await user.click(screen.getByTitle('Reset Tool'));
    expect(screen.queryByText('Epoch input error')).toBeNull();
  });
});

describe('ISO input', () => {
  it.each([
    ['2023-11-14T22:13:20.123Z', '1700000000123'],
    ['2023-11-14T17:13:20-05:00', '1700000000000'],
    ['2023-11-15T07:13:20', '1700000000000'], // no offset: local time
    ['1970-01-01', '0'], // date only: UTC
    ['1969-12-31T23:59:59.999Z', '-1'],
  ])('converts %s to milliseconds', (input, expected) => {
    renderApp(<timeTool.Component />);
    typeIso(input);
    expect(epochInput().value).toBe(expected);
    expect(value('Unix (milliseconds)')).toBe(expected);
  });

  it('writes whole seconds, rounded down, when the unit is seconds', async () => {
    const { user } = renderApp(<timeTool.Component />);
    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    typeIso('2023-11-14T22:13:20.999Z');
    expect(epochInput().value).toBe('1700000000');
    typeIso('1969-12-31T23:59:59.500Z');
    expect(epochInput().value).toBe('-1');
  });

  it('reports an unreadable date until it is corrected or cleared', () => {
    renderApp(<timeTool.Component />);
    typeIso('2024-13-01');
    expect(screen.getByText('ISO input error')).toBeTruthy();
    expect(screen.getByText('ISO 8601 format is invalid.')).toBeTruthy();

    typeIso('2024-12-01T00:00:00Z');
    expect(screen.queryByText('ISO input error')).toBeNull();
    expect(value('UTC')).toBe('2024-12-01T00:00:00.000Z');

    typeIso('');
    expect(epochInput().value).toBe('');
    expect(value('UTC')).toBe('-');
  });

  it('clears an earlier error in the other field', () => {
    renderApp(<timeTool.Component />);
    typeEpoch('x');
    typeIso('1970-01-01T00:00:00Z');
    expect(screen.queryByText('Epoch input error')).toBeNull();

    typeIso('nonsense');
    typeEpoch('1');
    expect(screen.queryByText('ISO input error')).toBeNull();
  });
});

describe('time zones', () => {
  it('follows the daylight saving change of the system zone', () => {
    useZone('America/New_York');
    renderApp(<timeTool.Component />);
    typeEpoch(String(Date.UTC(2024, 2, 10, 6, 59, 59)));
    expect(isoInput().value).toBe('2024-03-10T01:59:59-05:00');
    typeEpoch(String(Date.UTC(2024, 2, 10, 7)));
    expect(isoInput().value).toBe('2024-03-10T03:00:00-04:00');
    expect(value('Local Time')).toBe('2024-03-10 03:00:00.000 -04:00');
  });

  it('switches the ISO field between local time and UTC without moving the instant', async () => {
    useZone('America/New_York');
    const { user } = renderApp(<timeTool.Component />);
    typeEpoch('1700000000123');
    expect(isoInput().value).toBe('2023-11-14T17:13:20.123-05:00');

    await user.click(screen.getByRole('button', { name: 'UTC' }));
    expect(isoInput().value).toBe('2023-11-14T22:13:20.123Z');
    expect(value('Unix (milliseconds)')).toBe('1700000000123');

    await user.click(screen.getByRole('button', { name: 'Local' }));
    expect(isoInput().value).toBe('2023-11-14T17:13:20.123-05:00');
  });

  it.each([
    [Date.UTC(2024, 0, 1, 15, 0, 5), '2024년 1월 2일 오전 12시 0분 5초'],
    [Date.UTC(2024, 0, 1, 3, 30), '2024년 1월 1일 오후 12시 30분 0초'],
    [Date.UTC(2024, 0, 1, 14, 59, 59), '2024년 1월 1일 오후 11시 59분 59초'],
    // 02:30 on this day does not exist in New York
    [Date.UTC(2024, 2, 9, 17, 30), '2024년 3월 10일 오전 2시 30분 0초'],
  ])('writes Korean 12-hour time for %s in a New York system', (epoch, expected) => {
    useZone('America/New_York');
    renderApp(<timeTool.Component />);
    typeEpoch(String(epoch));
    expect(value('Human Readable (Korea)')).toBe(expected);
  });
});

describe('actions', () => {
  it('fills in the current time in the selected unit and zone', async () => {
    const { user } = renderApp(<timeTool.Component />);
    vi.spyOn(Date, 'now').mockReturnValue(1700000000123);

    typeEpoch('x');
    await user.click(screen.getByRole('button', { name: 'Set to Now' }));
    expect(epochInput().value).toBe('1700000000123');
    expect(isoInput().value).toBe('2023-11-15T07:13:20.123+09:00');
    expect(screen.queryByText('Epoch input error')).toBeNull();

    await user.click(screen.getByRole('radio', { name: /^seconds/ }));
    await user.click(screen.getByRole('button', { name: 'UTC' }));
    await user.click(screen.getByRole('button', { name: 'Set to Now' }));
    expect(epochInput().value).toBe('1700000000');
    expect(isoInput().value).toBe('2023-11-14T22:13:20.123Z');
  });

  it('copies a single format and offers no copy button without a date', async () => {
    const { user } = renderApp(<timeTool.Component />);
    expect(value('RFC 2822')).toBe('-');
    expect(screen.queryByTitle(/^Copy/)).toBeNull();

    typeEpoch('0');
    await user.click(
      within(row('RFC 2822')).getByRole('button', { name: 'Copy RFC 2822' })
    );
    expect(await navigator.clipboard.readText()).toBe('Thu, 01 Jan 1970 00:00:00 GMT');
  });

  it('clears both fields on reset', async () => {
    const { user } = renderApp(<timeTool.Component />);
    typeEpoch('0');
    await user.click(screen.getByTitle('Reset Tool'));
    expect(epochInput().value).toBe('');
    expect(isoInput().value).toBe('');
    expect(value('UTC')).toBe('-');
  });
});

describe('stored state', () => {
  const restore = (state: object) =>
    localStorage.setItem('yowu-devtools:time:state', JSON.stringify({ state }));

  it.each([
    ['ms', '1700000000123', '1700000000123'],
    ['s', '1700000000', '1700000000000'],
  ])('derives the date from an epoch saved in %s', (epochUnit, epoch, expected) => {
    restore({ epochInput: epoch, epochUnit });
    renderApp(<timeTool.Component />);
    expect(value('Unix (milliseconds)')).toBe(expected);
  });

  it('reads far years as older versions stored them, without a sign', () => {
    // milliseconds taken as seconds: 1700000000123 s
    restore({ epochInput: '1700000000123', epochUnit: 's', isoInput: '55840-11-09T07:15:23+09:00' });
    renderApp(<timeTool.Component />);
    expect(value('Unix (seconds)')).toBe('1700000000123');
    expect(screen.queryByText('ISO input error')).toBeNull();
  });

  it('shows no date when only the other field is readable', () => {
    restore({ epochInput: 'abc', isoInput: '2024-01-01T00:00:00Z' });
    renderApp(<timeTool.Component />);
    expect(value('UTC')).toBe('-');
    expect(screen.getByText('Epoch input error')).toBeTruthy();
  });

  it.each(['abc', '8640000000000001'])('shows no date for a saved epoch of %s', (epoch) => {
    restore({ epochInput: epoch });
    renderApp(<timeTool.Component />);
    expect(value('UTC')).toBe('-');
  });
});
