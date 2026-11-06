import { addCalendarDays, isoWeekday, startOfWeek } from '../../lib/dates';
import type {
  Habit,
  HabitCompletion,
  HabitSchedule,
  IsoWeekday,
} from '../../types/domain';
import { pick } from '../../i18n/active';
import { habitMessages } from './habit-messages';

const ISO_WEEKDAYS: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

/** Monday-first weekdays with names in the active interface language. */
export function weekdays(): ReadonlyArray<{
  day: IsoWeekday;
  name: string;
  short: string;
}> {
  const names = pick(habitMessages).weekdays;
  return ISO_WEEKDAYS.map((day) => {
    const [name = '', short = ''] = names[day - 1] ?? [];
    return { day, name, short };
  });
}

export function isHabitScheduled(
  schedule: HabitSchedule,
  date: string,
): boolean {
  const weekday = isoWeekday(date);
  return (
    schedule.kind !== 'specific_weekdays' ||
    schedule.days.some((day) => day === weekday)
  );
}

export function isHabitRelevant(habit: Habit, date: string): boolean {
  return habit.status === 'active' && isHabitScheduled(habit.schedule, date);
}

export function scheduleLabel(schedule: HabitSchedule): string {
  const t = pick(habitMessages);
  if (schedule.kind === 'daily') return t.everyDay;
  if (schedule.kind === 'weekly_target') return t.perWeek(schedule.target);
  return weekdays()
    .filter(({ day }) => schedule.days.includes(day))
    .map(({ short }) => short)
    .join(', ');
}

export function weeklyCompletionCount(
  completions: HabitCompletion[],
  habitId: string,
  date: string,
): number {
  const start = startOfWeek(date);
  return new Set(
    completions
      .filter(
        (item) => item.habitId === habitId && startOfWeek(item.date) === start,
      )
      .map((item) => item.date),
  ).size;
}

export function habitProgress(
  habit: Habit,
  completions: HabitCompletion[],
  date: string,
): string {
  const t = pick(habitMessages);
  const count = weeklyCompletionCount(completions, habit.id, date);
  if (habit.schedule.kind === 'weekly_target')
    return t.weeklyProgress(count, habit.schedule.target);
  return t.recorded(count);
}

export function recentHabitDates(today: string): string[] {
  const dates = [today];
  for (let offset = 1; offset < 14; offset += 1) {
    try {
      dates.push(addCalendarDays(today, -offset));
    } catch {
      break;
    } // The supported calendar begins at year 1.
  }
  return dates;
}
