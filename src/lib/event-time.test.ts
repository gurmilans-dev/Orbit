import { describe, expect, it } from 'vitest';
import { calendarEventDraftSchema } from '../types/domain';
import {
  dayInterval,
  eventTimeLabel,
  localEventFields,
  localTimeChoices,
  resolveLocalTime,
} from './event-time';
import {
  weekDates,
  adjacentWeek,
  eventsOnDay,
  tasksOnDay,
} from '../features/planner/planner-rules';
import { taskSchema, calendarEventSchema } from '../types/domain';

const draft = {
  title: 'Synthetic appointment',
  startsAt: '2026-10-19T08:00:00.000Z',
  endsAt: '2026-10-19T09:00:00.000Z',
  timeZone: 'Europe/Rome',
};

describe('appointment time semantics', () => {
  it('labels repeated local hours with their offsets so a forward interval is unambiguous', () => {
    expect(
      eventTimeLabel(
        '2026-10-25T00:30:00.000Z',
        '2026-10-25T01:15:00.000Z',
        'Europe/Rome',
      ),
    ).toBe('02:30 (UTC+02:00)–02:15 (UTC+01:00)');
  });

  it('validates canonical instants, positive durations and named timezones', () => {
    expect(calendarEventDraftSchema.safeParse(draft).success).toBe(true);
    for (const patch of [
      { title: ' ' },
      { startsAt: 'invalid' },
      { startsAt: '2026-02-30T08:00:00.000Z' },
      { startsAt: '2026-10-19T10:00:00.000+02:00' },
      { startsAt: '2026-10-19T08:00:00Z' },
      { endsAt: draft.startsAt },
      { timeZone: 'Missing/Zone' },
      { timeZone: '+02:00' },
    ])
      expect(
        calendarEventDraftSchema.safeParse({ ...draft, ...patch }).success,
      ).toBe(false);
  });
  it.each([
    [
      'Europe/Rome',
      '2026-03-29',
      '02:30',
      '2026-10-25',
      '02:30',
      '2026-10-25T00:30:00.000Z',
      '2026-10-25T01:30:00.000Z',
    ],
    [
      'America/New_York',
      '2026-03-08',
      '02:30',
      '2026-11-01',
      '01:30',
      '2026-11-01T05:30:00.000Z',
      '2026-11-01T06:30:00.000Z',
    ],
    [
      'Australia/Lord_Howe',
      '2026-10-04',
      '02:15',
      '2026-04-05',
      '01:45',
      '2026-04-04T14:45:00.000Z',
      '2026-04-04T15:15:00.000Z',
    ],
  ])(
    'rejects gaps and explicitly resolves both occurrences in %s',
    (zone, gapDate, gapTime, foldDate, foldTime, earlier, later) => {
      expect(localTimeChoices(gapDate, gapTime, zone)).toEqual([]);
      expect(() => resolveLocalTime(gapDate, gapTime, zone, '')).toThrow(
        'does not exist',
      );
      expect(
        localTimeChoices(foldDate, foldTime, zone).map(
          (choice) => choice.instant,
        ),
      ).toEqual([earlier, later]);
      expect(() => resolveLocalTime(foldDate, foldTime, zone, '')).toThrow(
        'occurs twice',
      );
      expect(resolveLocalTime(foldDate, foldTime, zone, earlier)).toBe(earlier);
      expect(resolveLocalTime(foldDate, foldTime, zone, later)).toBe(later);
    },
  );
  it('uses actual local day boundaries across 23/25-hour and skipped days', () => {
    const hours = (date: string) => {
      const { start, end } = dayInterval(date, 'Europe/Rome');
      return (Date.parse(end) - Date.parse(start)) / 3600000;
    };
    expect(hours('2026-03-29')).toBe(23);
    expect(hours('2026-10-25')).toBe(25);
    const skipped = dayInterval('2011-12-30', 'Pacific/Apia');
    expect(skipped.start).toBe(skipped.end);
    expect(localTimeChoices('invalid', '10:00', 'UTC')).toEqual([]);
    expect(() => resolveLocalTime('2026-10-19', '24:30', 'UTC', '')).toThrow(
      'valid time',
    );
  });
  it('displays the same instant in the viewing zone without changing stored times', () => {
    expect(localEventFields(draft.startsAt, 'Europe/Rome')).toEqual({
      date: '2026-10-19',
      time: '10:00',
    });
    expect(localEventFields(draft.startsAt, 'America/New_York')).toEqual({
      date: '2026-10-19',
      time: '04:00',
    });
    expect(eventTimeLabel(draft.startsAt, draft.endsAt, 'Europe/Rome')).toBe(
      '10:00–11:00',
    );
  });
});

describe('weekly planning rules', () => {
  it('keeps seven civil dates across leap, year and DST boundaries', () => {
    expect(weekDates('2027-01-01')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(weekDates('2024-02-29')).toContain('2024-02-29');
    expect(weekDates('2026-03-29')[6]).toBe('2026-03-29');
    expect(adjacentWeek('2026-03-23', 1)).toBe('2026-03-30');
    expect(adjacentWeek('0001-01-01', -1)).toBeUndefined();
  });
  it('uses scheduled dates, retains completed tasks and never schedules a deadline-only task', () => {
    const base = {
      id: crypto.randomUUID(),
      title: 'Synthetic task',
      status: 'open',
      createdAt: '2026-10-19T10:00:00.000Z',
      updatedAt: '2026-10-19T10:00:00.000Z',
    };
    const scheduled = taskSchema.parse({
      ...base,
      scheduledDate: '2026-10-19',
      status: 'completed',
      completedAt: base.updatedAt,
    });
    const deadlineOnly = taskSchema.parse({
      ...base,
      id: crypto.randomUUID(),
      dueDate: '2026-10-19',
    });
    expect(tasksOnDay([scheduled, deadlineOnly], '2026-10-19')).toEqual([
      scheduled,
    ]);
  });
  it('uses half-open intervals for multi-day events, including exact midnight endings', () => {
    const event = calendarEventSchema.parse({
      ...draft,
      id: crypto.randomUUID(),
      createdAt: draft.startsAt,
      updatedAt: draft.startsAt,
      startsAt: '2026-10-18T21:00:00.000Z',
      endsAt: '2026-10-19T22:00:00.000Z',
    });
    expect(eventsOnDay([event], '2026-10-18', 'Europe/Rome')).toEqual([event]);
    expect(eventsOnDay([event], '2026-10-19', 'Europe/Rome')).toEqual([event]);
    expect(eventsOnDay([event], '2026-10-20', 'Europe/Rome')).toEqual([]);
  });
});
