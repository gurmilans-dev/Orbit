import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../../types/domain';
import { buildDayTrack, nextUp } from './day-track';

const zone = 'Europe/Rome';
const stamp = '2026-10-01T00:00:00.000Z';
function event(title: string, startsAt: string, endsAt: string): CalendarEvent {
  return {
    id: crypto.randomUUID(),
    title,
    startsAt,
    endsAt,
    timeZone: zone,
    createdAt: stamp,
    updatedAt: stamp,
  };
}
const lecture = event(
  'Synthetic lecture',
  '2026-10-20T07:00:00.000Z',
  '2026-10-20T09:00:00.000Z',
);
const physio = event(
  'Synthetic appointment',
  '2026-10-20T13:00:00.000Z',
  '2026-10-20T13:45:00.000Z',
);
const nowMs = Date.parse('2026-10-20T12:12:00.000Z'); // 14:12 in Rome

describe('day track', () => {
  it('places events on a 06:00–24:00 local window and marks past, now and later', () => {
    const track = buildDayTrack([physio, lecture], '2026-10-20', zone, nowMs);
    expect(track.segments.map((segment) => segment.title)).toEqual([
      'Synthetic lecture',
      'Synthetic appointment',
    ]);
    const [first, second] = track.segments;
    expect(first?.left).toBeCloseTo((3 / 18) * 100);
    expect(first?.width).toBeCloseTo((2 / 18) * 100);
    expect(first?.timing).toBe('past');
    expect(second?.timing).toBe('upcoming');
    expect(track.now).toBeCloseTo((8.2 / 18) * 100);
    expect(track.hours[0]).toEqual({ label: '06', left: 0 });
  });

  it('starts at midnight when an event begins before 06:00 and clamps cross-day events', () => {
    const early = event(
      'Synthetic early train',
      '2026-10-19T21:30:00.000Z', // 23:30 the previous evening
      '2026-10-20T03:00:00.000Z',
    );
    const track = buildDayTrack([early], '2026-10-20', zone, nowMs);
    expect(track.hours[0]).toEqual({ label: '00', left: 0 });
    expect(track.segments[0]?.left).toBe(0);
    expect(track.segments[0]?.width).toBeCloseTo((5 / 24) * 100);
  });

  it('keeps real proportions on a 25-hour daylight-saving day', () => {
    const night = event(
      'Synthetic night shift',
      '2026-10-24T23:00:00.000Z', // 01:00 CEST, before the clocks go back
      '2026-10-25T00:00:00.000Z',
    );
    const noon = event(
      'Synthetic noon',
      '2026-10-25T11:00:00.000Z', // 12:00 CET
      '2026-10-25T12:00:00.000Z',
    );
    const track = buildDayTrack([noon, night], '2026-10-25', zone, 0);
    // Midnight CEST (22:00Z) to midnight CET (23:00Z) is 25 real hours.
    expect(track.segments[1]?.left).toBeCloseTo((13 / 25) * 100);
    expect(track.now).toBeUndefined();
  });

  it('moves overlapping events to a second lane', () => {
    const overlap = event(
      'Synthetic overlap',
      '2026-10-20T08:00:00.000Z',
      '2026-10-20T10:00:00.000Z',
    );
    const lanes = buildDayTrack(
      [lecture, overlap],
      '2026-10-20',
      zone,
      nowMs,
    ).segments.map((segment) => segment.lane);
    expect(lanes).toEqual([0, 1]);
  });
});

describe('next up', () => {
  it('describes the current appointment, then the next one with a relative time', () => {
    expect(
      nextUp([lecture, physio], zone, Date.parse('2026-10-20T07:30:00.000Z')),
    ).toEqual({ kind: 'current', title: 'Synthetic lecture', until: '11:00' });
    expect(nextUp([lecture, physio], zone, nowMs)).toEqual({
      kind: 'next',
      title: 'Synthetic appointment',
      at: '15:00',
      relative: 'in 48 min',
      soon: true,
    });
    expect(
      nextUp([lecture], zone, Date.parse('2026-10-20T03:00:00.000Z')),
    ).toMatchObject({ relative: 'in 4 h', soon: false });
    expect(nextUp([lecture], zone, nowMs)).toEqual({ kind: 'none' });
  });
});
