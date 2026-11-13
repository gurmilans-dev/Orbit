import type { ReactNode } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Check,
  CircleDashed,
  ListTodo,
  ListPlus,
  Repeat2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type {
  Task,
  CalendarEvent,
  Habit,
  HabitCompletion,
} from '../../types/domain';
import { formatCalendarDate } from '../../lib/dates';
import { CalendarEventRow } from '../calendar/CalendarEventRow';
import { isHabitRelevant } from '../habits/habit-rules';
import { eventsOnDay, tasksOnDay } from './planner-rules';
import { capitalize } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { plannerMessages } from './planner-messages';

export function PlannerDay({
  day,
  today,
  selectedDay,
  zone,
  tasks,
  events,
  habits,
  completions,
  allReady,
  appointmentsReady = allReady,
  tasksReady = allReady,
  showEmptyAppointments = false,
  showAddActions = true,
  rows,
  onEditEvent,
  onFeedback,
  onAddTask,
  onAddEvent,
}: {
  day: string;
  today: string;
  selectedDay: string;
  zone: string;
  tasks: Task[];
  events: CalendarEvent[];
  habits: Habit[];
  completions: HabitCompletion[];
  allReady: boolean;
  appointmentsReady?: boolean;
  tasksReady?: boolean;
  showEmptyAppointments?: boolean;
  showAddActions?: boolean;
  rows: (items: Task[], date: string) => ReactNode;
  onEditEvent: (event: CalendarEvent) => void;
  onFeedback: (message: string) => void;
  onAddTask: () => void;
  onAddEvent: () => void;
}) {
  const t = useMessages(plannerMessages);
  const dayTasks = tasksOnDay(tasks, day);
  const dayEvents = eventsOnDay(events, day, zone);
  const dayHabits = habits.filter(
    (habit) =>
      habit.schedule.kind !== 'weekly_target' && isHabitRelevant(habit, day),
  );
  const completed = dayTasks.filter((task) => task.status === 'completed');
  const cancelled = dayTasks.filter((task) => task.status === 'cancelled');
  const openTasks = dayTasks.filter((task) => task.status === 'open');
  return (
    <section
      id={`planner-day-${day}`}
      tabIndex={-1}
      className={`planner-day ${day === today ? 'is-today' : ''}`}
      data-selected={day === selectedDay}
      aria-label={formatCalendarDate(day, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })}
    >
      <header className="planner-day-heading">
        <span className="planner-date-number" aria-hidden="true">
          {formatCalendarDate(day, { day: 'numeric' })}
        </span>
        <div className="planner-date-copy">
          <h3>{capitalize(formatCalendarDate(day, { weekday: 'long' }))}</h3>
          <p>
            {formatCalendarDate(day, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
          {day === today && <span className="day-today">{t.today}</span>}
        </div>
      </header>
      {showAddActions && (
        <div className="planner-day-add">
          <Button
            variant="ghost"
            className="icon-button"
            icon={CalendarPlus}
            aria-label={t.addAppointmentFor(
              formatCalendarDate(day, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
            )}
            title={t.addAppointment}
            onClick={onAddEvent}
          />
          <Button
            variant="ghost"
            className="icon-button"
            icon={ListPlus}
            aria-label={t.addTaskFor(
              formatCalendarDate(day, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }),
            )}
            title={t.addTask}
            onClick={onAddTask}
          />
        </div>
      )}
      <div className="planner-day-counts">
        {appointmentsReady && (
          <>
            <span title={t.appointmentsCount(dayEvents.length)}>
              <CalendarDays size={15} aria-hidden="true" />
              <span aria-hidden="true">{dayEvents.length}</span>
              <span className="sr-only">
                {t.appointmentsCount(dayEvents.length)}
              </span>
            </span>
          </>
        )}
        {tasksReady && (
          <span title={t.tasksCount(openTasks.length)}>
            <ListTodo size={15} aria-hidden="true" />
            <span aria-hidden="true">{openTasks.length}</span>
            <span className="sr-only">{t.tasksCount(openTasks.length)}</span>
          </span>
        )}
      </div>
      <div className="planner-day-content">
        {showEmptyAppointments &&
          appointmentsReady &&
          dayEvents.length === 0 && (
            <p className="compact-empty">{t.noAppointments}</p>
          )}
        {dayEvents.length > 0 && (
          <div className="planner-group planner-events">
            <h4>
              <CalendarDays size={14} aria-hidden="true" />
              {t.appointments}
              <span className="planner-group-count">{dayEvents.length}</span>
            </h4>
            <ul className="event-list">
              {dayEvents.map((event) => (
                <CalendarEventRow
                  key={event.id}
                  event={event}
                  zone={zone}
                  onEdit={onEditEvent}
                  onFeedback={onFeedback}
                />
              ))}
            </ul>
          </div>
        )}
        {dayTasks.length > 0 && (
          <div className="planner-group planner-tasks">
            <h4>
              <ListTodo size={14} aria-hidden="true" />
              {t.tasks}
              <span className="planner-group-count">{dayTasks.length}</span>
            </h4>
            {rows(openTasks, day)}
            {completed.length > 0 && (
              <details className="task-group">
                <summary>{t.completed(completed.length)}</summary>
                {rows(completed, day)}
              </details>
            )}
            {cancelled.length > 0 && (
              <details className="task-group">
                <summary>{t.cancelled(cancelled.length)}</summary>
                {rows(cancelled, day)}
              </details>
            )}
          </div>
        )}
        {dayHabits.length > 0 && (
          <div className="planner-group planner-day-routines">
            <h4>
              <Repeat2 size={14} aria-hidden="true" />
              {t.routines}
            </h4>
            <ul className="planner-routines">
              {dayHabits.map((habit) => {
                const recorded = completions.some(
                  (completion) =>
                    completion.habitId === habit.id && completion.date === day,
                );
                return (
                  <li key={habit.id}>
                    <span>{habit.title}</span>
                    <StatusBadge
                      plain
                      icon={recorded ? Check : CircleDashed}
                      tone={recorded ? 'success' : 'neutral'}
                    >
                      {recorded
                        ? t.routineCompleted
                        : day > today
                          ? t.routineScheduled
                          : t.routineNotRecorded}
                    </StatusBadge>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {!showEmptyAppointments &&
          allReady &&
          !dayTasks.length &&
          !dayEvents.length &&
          !dayHabits.length && (
            <p className="compact-empty">{t.nothingPlanned}</p>
          )}
      </div>
    </section>
  );
}
