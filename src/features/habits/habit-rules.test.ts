import { afterEach, describe, expect, it } from 'vitest';
import {
  habitSchema,
  habitScheduleSchema,
  habitCompletionSchema,
} from '../../types/domain';
import { isoWeekday, startOfWeek } from '../../lib/dates';
import {
  habitProgress,
  isHabitRelevant,
  isHabitScheduled,
  recentHabitDates,
  weeklyCompletionCount,
} from './habit-rules';

const now = '2026-10-19T10:00:00.000Z';
const habit = habitSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic routine',
  schedule: { kind: 'daily' },
  status: 'active',
  createdAt: now,
  updatedAt: now,
});
const originalZone = process.env.TZ;
afterEach(() => {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
});

describe('habit schedules and civil weeks', () => {
  it('rejects invalid schedules, titles and contradictory archive state', () => {
    for (const schedule of [
      { kind: 'specific_weekdays', days: [] },
      { kind: 'specific_weekdays', days: [1, 1] },
      { kind: 'specific_weekdays', days: [0, 8] },
      { kind: 'weekly_target', target: 0 },
      { kind: 'weekly_target', target: 8 },
      { kind: 'weekly_target', target: 2.5 },
      { kind: 'daily', target: 3 },
    ])
      expect(habitScheduleSchema.safeParse(schedule).success).toBe(false);
    expect(habitSchema.safeParse({ ...habit, title: ' ' }).success).toBe(false);
    expect(
      habitSchema.safeParse({ ...habit, status: 'archived' }).success,
    ).toBe(false);
    expect(
      habitCompletionSchema.safeParse({
        id: crypto.randomUUID(),
        habitId: habit.id,
        date: '2026-02-29',
        completedAt: now,
      }).success,
    ).toBe(false);
  });
  it('uses daily, ISO weekdays and flexible targets without generating tasks', () => {
    expect(isHabitRelevant(habit, '2026-10-19')).toBe(true);
    expect(
      isHabitRelevant(
        { ...habit, status: 'archived', archivedAt: now },
        '2026-10-19',
      ),
    ).toBe(false);
    expect(
      isHabitScheduled(
        { kind: 'specific_weekdays', days: [1, 7] },
        '2026-10-18',
      ),
    ).toBe(true);
    expect(
      isHabitScheduled(
        { kind: 'specific_weekdays', days: [1, 7] },
        '2026-10-20',
      ),
    ).toBe(false);
    expect(
      isHabitScheduled({ kind: 'weekly_target', target: 4 }, '2026-10-20'),
    ).toBe(true);
    expect(() => isoWeekday('invalid')).toThrow();
  });
  it.each(['Europe/Rome', 'America/New_York', 'Pacific/Auckland'])(
    'keeps Monday boundaries, leap days and DST stable in %s',
    (zone) => {
      process.env.TZ = zone;
      for (const [date, weekday, start] of [
        ['2026-03-29', 7, '2026-03-23'],
        ['2026-03-30', 1, '2026-03-30'],
        ['2026-10-25', 7, '2026-10-19'],
        ['2026-10-26', 1, '2026-10-26'],
        ['2024-02-29', 4, '2024-02-26'],
        ['2027-01-03', 7, '2026-12-28'],
      ] as const) {
        expect(isoWeekday(date)).toBe(weekday);
        expect(startOfWeek(date)).toBe(start);
      }
      expect(isoWeekday('0001-01-01')).toBe(1);
      expect(recentHabitDates('2024-03-01').slice(0, 3)).toEqual([
        '2024-03-01',
        '2024-02-29',
        '2024-02-28',
      ]);
    },
  );
  it('counts distinct actual dates in Monday–Sunday weeks, including beyond a target', () => {
    const completions = [
      '2026-10-18',
      '2026-10-19',
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
      '2026-10-25',
      '2026-10-26',
    ].map((date) => ({
      id: crypto.randomUUID(),
      habitId: habit.id,
      date,
      completedAt: now,
    }));
    expect(weeklyCompletionCount(completions, habit.id, '2026-10-25')).toBe(4);
    expect(weeklyCompletionCount(completions, habit.id, '2026-10-26')).toBe(1);
    expect(
      habitProgress(
        { ...habit, schedule: { kind: 'weekly_target', target: 3 } },
        completions,
        '2026-10-25',
      ),
    ).toBe('4 of 3 this week · Target reached');
    expect(recentHabitDates('0001-01-01')).toEqual(['0001-01-01']);
  });
});
