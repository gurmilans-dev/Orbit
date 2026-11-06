import { addCalendarDays, startOfWeek } from '../../lib/dates';
import { dayInterval, localEventFields } from '../../lib/event-time';
import { isHabitScheduled } from '../habits/habit-rules';
import type { Habit, HabitCompletion, Task } from '../../types/domain';

export function reviewInterval(week: string, zone: string) {
  const start = startOfWeek(week);
  return {
    start: dayInterval(start, zone).start,
    end: dayInterval(addCalendarDays(start, 6), zone).end,
  };
}
export function completedTasksInWeek(
  tasks: Task[],
  week: string,
  zone: string,
): Task[] {
  const interval = reviewInterval(week, zone);
  return tasks
    .filter(
      (task) =>
        task.status === 'completed' &&
        task.completedAt !== undefined &&
        task.completedAt >= interval.start &&
        task.completedAt < interval.end,
    )
    .sort(
      (a, b) =>
        (b.completedAt ?? '').localeCompare(a.completedAt ?? '') ||
        a.id.localeCompare(b.id),
    );
}
export function reviewHabitSummaries(
  habits: Habit[],
  completions: HabitCompletion[],
  week: string,
  zone: string,
) {
  const start = startOfWeek(week);
  const end = addCalendarDays(start, 6);
  return habits
    .map((habit) => {
      const dates = [
        ...new Set(
          completions
            .filter(
              (item) =>
                item.habitId === habit.id &&
                item.date >= start &&
                item.date <= end,
            )
            .map((item) => item.date),
        ),
      ].sort();
      const scheduled = dates.filter((date) =>
        isHabitScheduled(habit.schedule, date),
      ).length;
      return {
        habit,
        dates,
        count: dates.length,
        scheduled,
        extra: dates.length - scheduled,
      };
    })
    .filter(
      ({ habit, count }) =>
        count > 0 ||
        (habit.status === 'active' &&
          localEventFields(habit.createdAt, zone).date <= end),
    );
}
