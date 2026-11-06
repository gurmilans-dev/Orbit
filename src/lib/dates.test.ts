import { afterEach, describe, expect, it } from 'vitest';
import {
  addCalendarDays,
  formatCalendarDate,
  isCalendarDate,
  localDay,
} from './dates';

const originalZone = process.env.TZ;
afterEach(() => {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
});

describe('civil dates', () => {
  it('validates real days, leap centuries and the supported year range', () => {
    for (const value of ['2024-02-29', '2000-02-29', '0001-01-01'])
      expect(isCalendarDate(value)).toBe(true);
    for (const value of [
      '2026-02-29',
      '1900-02-29',
      '2026-04-31',
      '2026-1-01',
      '0000-01-01',
      '2026-01-01T00:00:00Z',
    ])
      expect(isCalendarDate(value)).toBe(false);
  });

  it.each(['Europe/Rome', 'America/New_York', 'Pacific/Auckland'])(
    'preserves dates around DST in %s',
    (zone) => {
      process.env.TZ = zone;
      for (const [before, after] of [
        ['2026-03-28', '2026-03-29'],
        ['2026-03-29', '2026-03-30'],
        ['2026-10-24', '2026-10-25'],
        ['2026-10-25', '2026-10-26'],
        ['2026-03-08', '2026-03-09'],
        ['2026-11-01', '2026-11-02'],
      ]) {
        if (!before || !after) throw new Error('Missing date fixture');
        expect(addCalendarDays(before, 1)).toBe(after);
        expect(addCalendarDays(after, -1)).toBe(before);
        expect(
          formatCalendarDate(
            before,
            { year: 'numeric', month: '2-digit', day: '2-digit' },
            'sv-SE',
          ),
        ).toBe(before);
      }
    },
  );

  it('derives Today from local midnight rather than UTC midnight', () => {
    process.env.TZ = 'Europe/Rome';
    expect(localDay(new Date('2026-03-28T23:30:00Z'))).toBe('2026-03-29');
    process.env.TZ = 'America/Los_Angeles';
    expect(localDay(new Date('2026-03-29T00:30:00Z'))).toBe('2026-03-28');
  });

  it('formats a civil day even when the host timezone skipped that entire day', () => {
    process.env.TZ = 'Pacific/Apia';
    expect(
      formatCalendarDate(
        '2011-12-30',
        { year: 'numeric', month: '2-digit', day: '2-digit' },
        'sv-SE',
      ),
    ).toBe('2011-12-30');
    expect(formatCalendarDate('2011-12-30', { weekday: 'long' }, 'en-GB')).toBe(
      'Friday',
    );
    expect(formatCalendarDate('0001-01-01', { year: 'numeric' }, 'en-GB')).toBe(
      '1',
    );
  });

  it('crosses month/year boundaries and rejects invalid arithmetic', () => {
    expect(addCalendarDays('2024-02-28', 2)).toBe('2024-03-01');
    expect(addCalendarDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(() => addCalendarDays('2026-02-30', 1)).toThrow(RangeError);
    expect(() => addCalendarDays('2026-01-01', 0.5)).toThrow(RangeError);
    expect(() => addCalendarDays('9999-12-31', 1)).toThrow(RangeError);
    expect(() => localDay(new Date('invalid'))).toThrow(RangeError);
  });
});
