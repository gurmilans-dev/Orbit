import type { ReactNode } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListTodo,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { MonthJump } from './MonthJump';
import {
  formatCalendarDate,
  formatCalendarRange,
  startOfWeek,
} from '../../lib/dates';
import { adjacentWeek, weekDates } from './planner-rules';
import { capitalize } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { plannerMessages } from './planner-messages';
import { adjacentMonth } from './month-rules';
import type { DayCounts } from './MonthCalendar';

export function WeekControls({
  weekStart,
  selectedDay,
  today,
  zone,
  actions,
  dayCounts,
  onMoveWeek,
  onSelectDay,
  onCurrentWeek,
  month = false,
}: {
  weekStart: string;
  selectedDay: string;
  today: string;
  zone: string;
  actions: ReactNode;
  dayCounts: Record<string, DayCounts>;
  month?: boolean;
  onMoveWeek: (date: string) => void;
  onSelectDay: (date: string) => void;
  onCurrentWeek: () => void;
}) {
  const t = useMessages(plannerMessages);
  const previous = month
    ? adjacentMonth(selectedDay, -1)
    : adjacentWeek(weekStart, -1);
  const next = month
    ? adjacentMonth(selectedDay, 1)
    : adjacentWeek(weekStart, 1);
  const move = onMoveWeek;
  const days = weekDates(weekStart);
  return (
    <>
      <div className="planner-command-bar">
        <div
          className="week-toolbar"
          role="group"
          aria-label={month ? t.monthNavigation : t.weekNavigation}
        >
          <div className="week-arrows">
            <Button
              variant="ghost"
              className="icon-button"
              icon={ChevronLeft}
              aria-label={month ? t.previousMonth : t.previousWeek}
              title={month ? t.previousMonth : t.previousWeek}
              disabled={!previous}
              onClick={() => {
                if (previous) move(previous);
              }}
            />
            <Button
              variant="ghost"
              className="icon-button"
              icon={ChevronRight}
              aria-label={month ? t.nextMonth : t.nextWeek}
              title={month ? t.nextMonth : t.nextWeek}
              disabled={!next}
              onClick={() => {
                if (next) move(next);
              }}
            />
          </div>
          <h2 id="week-heading">
            {month
              ? capitalize(
                  formatCalendarDate(selectedDay, {
                    month: 'long',
                    year: 'numeric',
                  }),
                )
              : formatCalendarRange(weekStart, days.at(-1) ?? weekStart)}
          </h2>
          {(month || weekStart !== startOfWeek(today)) && (
            <Button
              variant="ghost"
              className="current-week-button"
              onClick={() => {
                onCurrentWeek();
              }}
            >
              {month ? t.today : t.currentWeek}
            </Button>
          )}
          <MonthJump date={selectedDay} onChange={move} />
        </div>
        {actions}
      </div>
      <p className="planner-zone field-help">{t.timesShownIn(zone)}</p>
      {!month && (
        <div className="week-days" role="group" aria-label={t.daysOfWeek}>
          {days.map((day) => (
            <Button
              key={day}
              variant="ghost"
              aria-label={formatCalendarDate(day, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              aria-description={
                dayCounts[day]
                  ? `${dayCounts[day].appointments === undefined ? t.appointmentsPending : t.appointmentsCount(dayCounts[day].appointments)}, ${dayCounts[day].tasks === undefined ? t.tasksPending : t.tasksCount(dayCounts[day].tasks)}`
                  : undefined
              }
              aria-pressed={day === selectedDay}
              aria-current={day === today ? 'date' : undefined}
              aria-controls={`planner-day-${day}`}
              onClick={() => onSelectDay(day)}
            >
              <span>
                {capitalize(formatCalendarDate(day, { weekday: 'short' }))}
              </span>
              <span className="day-number">
                {formatCalendarDate(day, { day: 'numeric' })}
              </span>
              {day === today && <span className="day-today">{t.today}</span>}
              <span className="week-day-counts" aria-hidden="true">
                {!!dayCounts[day]?.appointments && (
                  <span
                    title={t.appointmentsCount(dayCounts[day].appointments)}
                  >
                    <CalendarDays size={12} aria-hidden="true" />
                    {dayCounts[day].appointments}
                  </span>
                )}
                {!!dayCounts[day]?.tasks && (
                  <span title={t.tasksCount(dayCounts[day].tasks)}>
                    <ListTodo size={12} aria-hidden="true" />
                    {dayCounts[day].tasks}
                  </span>
                )}
              </span>
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
