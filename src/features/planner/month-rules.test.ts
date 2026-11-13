import { describe, expect, it } from 'vitest';
import { adjacentMonth, dateInMonth, monthDates } from './month-rules';
import { eventsOnDay, weekDates } from './planner-rules';
import { calendarEventSchema } from '../../types/domain';
import { dayInterval } from '../../lib/event-time';

describe('month navigation with civil dates', () => {
  it.each([
    ['2021-02-10', 28, '2021-02-01', '2021-02-28'],
    ['2024-02-29', 35, '2024-01-29', '2024-03-03'],
    ['2026-03-15', 42, '2026-02-23', '2026-04-05'],
    ['2026-12-31', 35, '2026-11-30', '2027-01-03'],
  ])(
    'builds the full Monday–Sunday grid for %s',
    (date, length, first, last) => {
      const grid = monthDates(date);
      expect(grid).toHaveLength(length);
      expect(grid[0]).toBe(first);
      expect(grid.at(-1)).toBe(last);
      expect(new Set(grid).size).toBe(length);
    },
  );
  it('clamps day numbers and crosses years without timezone normalization', () => {
    expect(adjacentMonth('2024-01-31', 1)).toBe('2024-02-29');
    expect(adjacentMonth('2026-01-31', 1)).toBe('2026-02-28');
    expect(adjacentMonth('2026-12-31', 1)).toBe('2027-01-31');
    expect(adjacentMonth('2026-01-31', -1)).toBe('2025-12-31');
    expect(dateInMonth('2026-10-31', 2026, 4)).toBe('2026-04-30');
  });
  it('clips overflow cells at the supported year limits without crashing weekly views', () => {
    expect(monthDates('0001-01-01')[0]).toBe('0001-01-01');
    expect(monthDates('9999-12-31').slice(-2)).toEqual([undefined, undefined]);
    expect(weekDates('9999-12-31')).toEqual([
      '9999-12-27',
      '9999-12-28',
      '9999-12-29',
      '9999-12-30',
      '9999-12-31',
    ]);
    expect(adjacentMonth('0001-01-01', -1)).toBeUndefined();
    expect(adjacentMonth('9999-12-31', 1)).toBeUndefined();
    for (const [year, month] of [
      [0, 1],
      [10000, 1],
      [2026, 13],
      [2026.5, 2],
    ])
      expect(() => dateInMonth('2026-01-01', year!, month!)).toThrow(
        RangeError,
      );
    expect(() => monthDates('2026-02-30')).toThrow(RangeError);
  });
});

describe('month appointment occupancy', () => {
  it.each(['2026-03-29', '2026-10-25'])(
    'uses actual local-day bounds across Rome DST on %s',
    (date) => {
      const { start, end } = dayInterval(date, 'Europe/Rome');
      const event = calendarEventSchema.parse({
        id: crypto.randomUUID(),
        title: 'Synthetic midnight ending',
        startsAt: start,
        endsAt: end,
        timeZone: 'Europe/Rome',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(eventsOnDay([event], date, 'Europe/Rome')).toEqual([event]);
      expect(
        eventsOnDay(
          [event],
          date === '2026-03-29' ? '2026-03-30' : '2026-10-26',
          'Europe/Rome',
        ),
      ).toEqual([]);
    },
  );
  it('counts multi-day overlap once per day in the viewing zone', () => {
    const event = calendarEventSchema.parse({
      id: crypto.randomUUID(),
      title: 'Synthetic multi-day',
      startsAt: '2026-10-30T23:00:00.000Z',
      endsAt: '2026-11-02T23:00:00.000Z',
      timeZone: 'UTC',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    for (const day of ['2026-10-31', '2026-11-01', '2026-11-02'])
      expect(eventsOnDay([event], day, 'Europe/Rome')).toEqual([event]);
    expect(eventsOnDay([event], '2026-10-30', 'Europe/Rome')).toEqual([]);
    expect(eventsOnDay([event], '2026-11-03', 'Europe/Rome')).toEqual([]);
    expect(eventsOnDay([event], '2026-10-30', 'UTC')).toEqual([event]);
  });
});
