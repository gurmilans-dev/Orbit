import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListTodo,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { DateJump } from '../../components/ui/DateJump';
import {
  addCalendarDays,
  formatCalendarDate,
  formatCalendarRange,
  isCalendarDate,
  startOfWeek,
} from '../../lib/dates';
import { adjacentWeek, weekDates } from './planner-rules';
import { capitalize } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { plannerMessages } from './planner-messages';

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
}: {
  weekStart: string;
  selectedDay: string;
  today: string;
  zone: string;
  actions: ReactNode;
  dayCounts: Record<string, { appointments: number; tasks: number }>;
  onMoveWeek: (date: string) => void;
  onSelectDay: (date: string) => void;
  onCurrentWeek: () => void;
}) {
  const t = useMessages(plannerMessages);
  const [error, setError] = useState(false);
  const previous = adjacentWeek(weekStart, -1);
  const next = adjacentWeek(weekStart, 1);
  const move = (date: string) => {
    setError(false);
    onMoveWeek(date);
  };
  return (
    <>
      <div className="planner-command-bar">
        <div
          className="week-toolbar"
          role="group"
          aria-label={t.weekNavigation}
        >
          <div className="week-arrows">
            <Button
              variant="ghost"
              className="icon-button"
              icon={ChevronLeft}
              aria-label={t.previousWeek}
              title={t.previousWeek}
              disabled={!previous}
              onClick={() => {
                if (previous) move(previous);
              }}
            />
            <Button
              variant="ghost"
              className="icon-button"
              icon={ChevronRight}
              aria-label={t.nextWeek}
              title={t.nextWeek}
              disabled={!next}
              onClick={() => {
                if (next) move(next);
              }}
            />
          </div>
          <h2 id="week-heading">
            {formatCalendarRange(weekStart, addCalendarDays(weekStart, 6))}
          </h2>
          {weekStart !== startOfWeek(today) && (
            <Button
              variant="ghost"
              className="current-week-button"
              onClick={() => {
                setError(false);
                onCurrentWeek();
              }}
            >
              {t.currentWeek}
            </Button>
          )}
          <DateJump
            label={t.weekContaining}
            value={selectedDay}
            onChange={(date) => {
              try {
                if (!isCalendarDate(date)) throw new RangeError();
                weekDates(date);
                move(date);
              } catch {
                setError(true);
              }
            }}
          />
        </div>
        {actions}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {t.weekRangeError}
        </p>
      )}
      <p className="planner-zone field-help">{t.timesShownIn(zone)}</p>
      <div className="week-days" role="group" aria-label={t.daysOfWeek}>
        {weekDates(weekStart).map((day) => (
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
                ? `${t.appointmentsCount(dayCounts[day].appointments)}, ${t.tasksCount(dayCounts[day].tasks)}`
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
                <span title={t.appointmentsCount(dayCounts[day].appointments)}>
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
    </>
  );
}
