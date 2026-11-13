import { useRef } from 'react';
import { CalendarDays, Check, ListTodo } from 'lucide-react';
import {
  addCalendarDays,
  formatCalendarDate,
  isoWeekday,
} from '../../lib/dates';
import { useMessages } from '../../i18n/language-context';
import { plannerMessages } from './planner-messages';
import { adjacentMonth, monthDates, shiftDay } from './month-rules';

export interface DayCounts {
  appointments: number | undefined;
  tasks: number | undefined;
}

export function MonthCalendar({
  date,
  today,
  counts,
  onSelect,
}: {
  date: string;
  today: string;
  counts: Record<string, DayCounts>;
  onSelect: (date: string) => void;
}) {
  const t = useMessages(plannerMessages);
  const root = useRef<HTMLDivElement>(null);
  const days = monthDates(date);
  function selectFromKeyboard(day: string, key: string) {
    const destination =
      key === 'ArrowLeft'
        ? shiftDay(day, -1)
        : key === 'ArrowRight'
          ? shiftDay(day, 1)
          : key === 'ArrowUp'
            ? shiftDay(day, -7)
            : key === 'ArrowDown'
              ? shiftDay(day, 7)
              : key === 'Home'
                ? shiftDay(day, 1 - isoWeekday(day))
                : key === 'End'
                  ? shiftDay(day, 7 - isoWeekday(day))
                  : key === 'PageUp'
                    ? adjacentMonth(day, -1)
                    : key === 'PageDown'
                      ? adjacentMonth(day, 1)
                      : undefined;
    if (destination) {
      onSelect(destination);
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLButtonElement>(`[data-date="${destination}"]`)
          ?.focus(),
      );
    }
  }
  return (
    <div
      ref={root}
      className="month-calendar"
      role="group"
      aria-label={t.monthGrid}
    >
      <div className="month-weekdays" aria-hidden="true">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index}>
            {formatCalendarDate(addCalendarDays('2026-01-05', index), {
              weekday: 'short',
            })}
          </span>
        ))}
      </div>
      <div className="month-days">
        {days.map((day, index) => {
          if (!day)
            return (
              <span className="month-placeholder" key={`empty-${index}`} />
            );
          const count = counts[day];
          const adjacent = day.slice(0, 7) !== date.slice(0, 7);
          const selected = day === date;
          const now = day === today;
          return (
            <button
              type="button"
              className="month-day"
              key={day}
              data-date={day}
              data-adjacent={adjacent}
              aria-pressed={selected}
              aria-current={now ? 'date' : undefined}
              aria-controls={`planner-day-${date}`}
              tabIndex={selected ? 0 : -1}
              aria-label={formatCalendarDate(day, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              aria-description={[
                now ? t.today : '',
                selected ? t.selected : '',
                adjacent ? t.outsideMonth : '',
                count?.appointments === undefined
                  ? t.appointmentsPending
                  : t.appointmentsCount(count.appointments),
                count?.tasks === undefined
                  ? t.tasksPending
                  : t.tasksCount(count.tasks),
              ]
                .filter(Boolean)
                .join(', ')}
              onClick={() => onSelect(day)}
              onKeyDown={(event) => {
                if (
                  [
                    'ArrowLeft',
                    'ArrowRight',
                    'ArrowUp',
                    'ArrowDown',
                    'Home',
                    'End',
                    'PageUp',
                    'PageDown',
                  ].includes(event.key)
                ) {
                  event.preventDefault();
                  selectFromKeyboard(day, event.key);
                }
              }}
            >
              <span className="month-date">
                {formatCalendarDate(day, { day: 'numeric' })}
                {selected && <Check size={12} aria-hidden="true" />}
              </span>
              <span className="month-counts" aria-hidden="true">
                {!!count?.appointments && (
                  <span title={t.appointmentsCount(count.appointments)}>
                    <CalendarDays size={12} />
                    {count.appointments}
                  </span>
                )}
                {!!count?.tasks && (
                  <span title={t.tasksCount(count.tasks)}>
                    <ListTodo size={12} />
                    {count.tasks}
                  </span>
                )}
              </span>
              {now && <span className="month-today" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
