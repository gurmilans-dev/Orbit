import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../../types/domain';
import {
  indexAppointments,
  normalizeAppointmentSearch,
  searchAppointments,
} from './appointment-search-rules';
const now = Date.parse('2026-10-19T10:00:00Z');
function event(
  id: string,
  startsAt: string,
  endsAt: string,
  title = 'Synthetic Caffè',
  description?: string,
): CalendarEvent {
  return {
    id,
    title,
    startsAt,
    endsAt,
    description,
    timeZone: 'Europe/Rome',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}
describe('appointment search rules', () => {
  const events = [
    event('past-old', '2026-01-01T08:00:00Z', '2026-01-01T09:00:00Z'),
    event(
      'future',
      '2028-02-29T08:00:00Z',
      '2028-02-29T09:00:00Z',
      undefined,
      'Meeting notes',
    ),
    event('ongoing', '2026-10-18T08:00:00Z', '2026-10-20T09:00:00Z'),
    event('just-ended', '2026-10-19T09:00:00Z', '2026-10-19T10:00:00Z'),
  ];
  it('matches words across title and notes regardless of accents, case and whitespace', () => {
    expect(normalizeAppointmentSearch('  CAFFE\u0300\n Meeting ')).toBe(
      'caffe meeting',
    );
    expect(
      searchAppointments(
        indexAppointments(events),
        '  CAFFE meeting ',
        'all',
        now,
      ).upcoming.map((e) => e.id),
    ).toEqual(['future']);
    expect(
      searchAppointments(indexAppointments(events), 'unknown', 'all', now),
    ).toEqual({ upcoming: [], past: [] });
    expect(
      searchAppointments(indexAppointments(events), ' ', 'all', now),
    ).toEqual({ upcoming: [], past: [] });
  });
  it('separates in-progress, future and finished events at the exact end instant', () => {
    const index = indexAppointments(events);
    const all = searchAppointments(index, 'c', 'all', now);
    expect(all.upcoming.map((e) => e.id)).toEqual(['ongoing', 'future']);
    expect(all.past.map((e) => e.id)).toEqual(['just-ended', 'past-old']);
    expect(searchAppointments(index, 'c', 'upcoming', now).past).toEqual([]);
    expect(searchAppointments(index, 'c', 'past', now).upcoming).toEqual([]);
  });
  it('orders ties deterministically without mutating the index or domain records', () => {
    const records = ['b', 'a'].map((id) =>
      event(id, '2026-10-19T11:00:00Z', '2026-10-19T12:00:00Z'),
    );
    const snapshot = structuredClone(records);
    const index = indexAppointments(records);
    expect(
      searchAppointments(index, 'c', 'all', now).upcoming.map((e) => e.id),
    ).toEqual(['a', 'b']);
    expect(records).toEqual(snapshot);
    expect(index.map((item) => item.event.id)).toEqual(['b', 'a']);
  });
  it('uses instants through DST, midnight and distant years, without indexing private resource fields', () => {
    const record = {
      ...event('dst', '2026-10-25T00:30:00Z', '2026-10-25T01:30:00Z'),
      meetingUrl: 'https://private.example.test/needle',
      contacts: [{ id: crypto.randomUUID(), email: 'needle@example.test' }],
    };
    const index = indexAppointments([record]);
    expect(searchAppointments(index, 'needle', 'all', now).upcoming).toEqual(
      [],
    );
    expect(
      searchAppointments(
        index,
        'caffe',
        'all',
        Date.parse('2026-10-25T01:29:59Z'),
      ).upcoming,
    ).toHaveLength(1);
    expect(
      searchAppointments(
        index,
        'caffe',
        'all',
        Date.parse('2026-10-25T01:30:00Z'),
      ).past,
    ).toHaveLength(1);
  });
  it('searches 5000 records and preserves the full count for progressive rendering', () => {
    const index = indexAppointments(
      Array.from({ length: 5000 }, (_, i) =>
        event(
          String(i).padStart(5, '0'),
          '2028-01-01T08:00:00Z',
          '2028-01-01T09:00:00Z',
        ),
      ),
    );
    expect(
      searchAppointments(index, 'caffe', 'all', now).upcoming,
    ).toHaveLength(5000);
  });
});
