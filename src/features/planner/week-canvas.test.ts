import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../../types/domain';
import { weekColumn } from './week-canvas';

function event(id: string, startsAt: string, endsAt: string): CalendarEvent {
  return {
    id,
    title: `Synthetic ${id}`,
    startsAt,
    endsAt,
    timeZone: 'Europe/Rome',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('weekly calendar projection', () => {
  it('clips multi-day events and excludes an event ending exactly at the start of the day', () => {
    const model = weekColumn(
      [
        event('ended', '2026-10-18T18:00:00.000Z', '2026-10-18T22:00:00.000Z'),
        event(
          'overnight',
          '2026-10-18T21:00:00.000Z',
          '2026-10-19T02:00:00.000Z',
        ),
        event(
          'crossing',
          '2026-10-19T21:00:00.000Z',
          '2026-10-20T01:00:00.000Z',
        ),
      ],
      '2026-10-19',
      'Europe/Rome',
    );
    expect(model.events.map((item) => item.event.id)).toEqual([
      'overnight',
      'crossing',
    ]);
    expect(model.events[0]?.top).toBe(0);
    expect(model.events[0]?.height).toBeCloseTo((4 / 24) * 100);
    expect(
      (model.events[1]?.top ?? 0) + (model.events[1]?.height ?? 0),
    ).toBeCloseTo(100);
  });

  it('keeps every overlapping event in a distinct lane and resets the next independent cluster', () => {
    const model = weekColumn(
      [
        event('a', '2026-10-19T07:00:00.000Z', '2026-10-19T10:00:00.000Z'),
        event('b', '2026-10-19T08:00:00.000Z', '2026-10-19T09:30:00.000Z'),
        event('c', '2026-10-19T08:30:00.000Z', '2026-10-19T09:00:00.000Z'),
        event('d', '2026-10-19T11:00:00.000Z', '2026-10-19T12:00:00.000Z'),
      ],
      '2026-10-19',
      'Europe/Rome',
    );
    expect(model.events.map((item) => [item.lane, item.lanes])).toEqual([
      [0, 3],
      [1, 3],
      [2, 3],
      [0, 1],
    ]);
  });

  it.each([
    [
      '2026-10-25',
      '2026-10-25T11:00:00.000Z',
      '2026-10-25T12:00:00.000Z',
      25,
      13,
    ],
    [
      '2026-03-29',
      '2026-03-29T10:00:00.000Z',
      '2026-03-29T11:00:00.000Z',
      23,
      11,
    ],
  ] as const)(
    'uses real instant proportions on the DST day %s',
    (day, start, end, hours, elapsed) => {
      const model = weekColumn([event('noon', start, end)], day, 'Europe/Rome');
      expect(model.events[0]?.top).toBeCloseTo((elapsed / hours) * 100);
      expect(model.events[0]?.height).toBeCloseTo((1 / hours) * 100);
      expect(
        model.hours.find((item) => item.label === '12:00')?.top,
      ).toBeCloseTo((elapsed / hours) * 100);
      expect(model.hours.some((item) => item.label === '02:00')).toBe(
        hours !== 23,
      );
    },
  );

  it('renders a wholly skipped local day without inventing an appointment or invalid coordinates', () => {
    expect(weekColumn([], '2011-12-30', 'Pacific/Apia')).toEqual({
      events: [],
      hours: [],
    });
  });
});
