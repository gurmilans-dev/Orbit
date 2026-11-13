import { addCalendarDays, startOfWeek } from '../../lib/dates';
import { dayInterval } from '../../lib/event-time';
import { orderedTasks } from '../tasks/task-rules';
import type { Task, CalendarEvent } from '../../types/domain';
import { shiftDay } from './month-rules';

export function weekDates(date: string): string[] {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => shiftDay(start, index)).filter(
    (day): day is string => day !== undefined,
  );
}
export function adjacentWeek(
  start: string,
  direction: -1 | 1,
): string | undefined {
  try {
    return weekDates(addCalendarDays(start, direction * 7))[0];
  } catch {
    return undefined;
  }
}
export function tasksOnDay(tasks: Task[], date: string): Task[] {
  return orderedTasks(tasks.filter((task) => task.scheduledDate === date));
}
export function eventsOnDay(
  events: CalendarEvent[],
  date: string,
  zone: string,
): CalendarEvent[] {
  const { start, end } = dayInterval(date, zone);
  if (start === end) return [];
  return events.filter(
    (event) =>
      Date.parse(event.startsAt) < Date.parse(end) &&
      Date.parse(event.endsAt) > Date.parse(start),
  );
}
