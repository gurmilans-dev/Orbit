import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useStorage } from '../../app/providers/storage-context';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { useDatabase } from '../../app/providers/storage-context';
import { readPlanningData } from '../../db/repositories/daily-plans';
import { createTask } from '../../db/repositories/tasks';
import type { CalendarEvent, Task, TaskDraft } from '../../types/domain';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useLocalDay } from '../../lib/use-local-day';
import { useViewingTimeZone } from '../../lib/use-viewing-time-zone';
import { dayInterval, localEventFields } from '../../lib/event-time';
import { actionErrorMessage } from '../../lib/action-errors';
import {
  addCalendarDays,
  formatCalendarDate,
  startOfWeek,
} from '../../lib/dates';
import { useHabitData } from '../habits/use-habit-data';
import { weeklyCompletionCount } from '../habits/habit-rules';
import { EventEditor } from '../calendar/EventEditor';
import { useCalendarEvents } from '../calendar/use-calendar-events';
import { TaskEditor } from '../tasks/TaskEditor';
import { TaskRow } from '../tasks/TaskRow';
import { TaskEditorScope } from '../tasks/TaskEditorScope';
import { orderedTasks } from '../tasks/task-rules';
import { eventsOnDay, weekDates } from './planner-rules';
import { PlannerDay } from './PlannerDay';
import { WeekControls } from './WeekControls';
import { useMessages } from '../../i18n/language-context';
import { plannerMessages } from './planner-messages';
import { WeekCanvas } from './WeekCanvas';
import { canvasMessages } from './canvas-messages';
import { CalendarDays, List, ListTodo, Plus } from 'lucide-react';

const fullDate = (date: string) =>
  formatCalendarDate(date, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export function PlannerPage() {
  const { state } = useStorage();
  const t = useMessages(plannerMessages);
  return (
    <div className="planner-page">
      <PageHeader title={t.title} description={t.description} />
      {state.status === 'ready' ? (
        <TaskEditorScope>
          <WeeklyPlanner />
        </TaskEditorScope>
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </div>
  );
}

function WeeklyPlanner() {
  const navigate = useNavigate();
  const db = useDatabase();
  const planningQuery = useCallback(() => readPlanningData(db), [db]);
  const t = useMessages(plannerMessages);
  const canvas = useMessages(canvasMessages);
  const [view, setView] = useState<'calendar' | 'agenda'>('calendar');
  const today = useLocalDay();
  const zone = useViewingTimeZone();
  const [chosenDate, setChosenDate] = useState<string>();
  const [pickedDay, setPickedDay] = useState<string>();
  const [feedback, setFeedback] = useState('');
  const [addingEvent, setAddingEvent] = useState<string>();
  const [editingEvent, setEditingEvent] = useState<{
    event: CalendarEvent;
    zone: string;
  }>();
  const [creatingFor, setCreatingFor] = useState<string | null | undefined>(
    null,
  );
  const [unscheduledOpen, setUnscheduledOpen] = useState(false);
  const weekStart = startOfWeek(chosenDate ?? today);
  const days = weekDates(weekStart);
  const weekEnd = addCalendarDays(weekStart, 6);
  const selectedDay =
    pickedDay && days.includes(pickedDay)
      ? pickedDay
      : days.includes(today)
        ? today
        : weekStart;
  const planning = useDatabaseQuery(planningQuery);
  const habitData = useHabitData();
  const appointments = useCalendarEvents(
    dayInterval(weekStart, zone).start,
    dayInterval(weekEnd, zone).end,
  );
  const tasks = planning.status === 'ready' ? planning.data.tasks : [];
  const events = appointments.status === 'ready' ? appointments.data : [];
  const habits =
    habitData.status === 'ready'
      ? habitData.data.habits.filter((habit) => habit.status === 'active')
      : [];
  const completions =
    habitData.status === 'ready' ? habitData.data.completions : [];
  const flexible = habits.filter(
    (habit) => habit.schedule.kind === 'weekly_target',
  );
  const unscheduled = orderedTasks(tasks.filter((task) => !task.scheduledDate));
  const allReady =
    planning.status === 'ready' &&
    appointments.status === 'ready' &&
    habitData.status === 'ready';
  function moveWeek(date: string) {
    setChosenDate(date);
    setPickedDay(date);
  }
  function selectDay(day: string) {
    setPickedDay(day);
    requestAnimationFrame(() => {
      const section = document.getElementById(`planner-day-${day}`);
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: 'start' });
    });
  }
  function taskUpdated(draft: TaskDraft) {
    setFeedback(
      draft.scheduledDate
        ? t.taskSavedFor(fullDate(draft.scheduledDate))
        : t.taskSavedUnscheduled,
    );
    if (!draft.scheduledDate) setUnscheduledOpen(true);
  }
  const rows = (items: Task[]) => {
    return (
      <ul className="task-list">
        {items.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            today={today}
            onDeleted={() => setFeedback(t.taskDeleted)}
            onMoved={() => setFeedback(t.taskMoved)}
            onUpdated={taskUpdated}
          />
        ))}
      </ul>
    );
  };
  return (
    <div className="planner-workspace" data-view={view}>
      <WeekControls
        weekStart={weekStart}
        selectedDay={selectedDay}
        today={today}
        zone={zone}
        dayCounts={
          allReady
            ? Object.fromEntries(
                days.map((day) => [
                  day,
                  {
                    appointments:
                      appointments.status === 'ready'
                        ? eventsOnDay(events, day, zone).length
                        : 0,
                    tasks:
                      planning.status === 'ready'
                        ? tasks.filter(
                            (task) =>
                              task.scheduledDate === day &&
                              task.status === 'open',
                          ).length
                        : 0,
                  },
                ]),
              )
            : {}
        }
        onMoveWeek={moveWeek}
        onSelectDay={selectDay}
        onCurrentWeek={() => {
          setChosenDate(undefined);
          setPickedDay(undefined);
        }}
        actions={
          <div className="planner-actions">
            <div
              className="planner-view-switch"
              role="group"
              aria-label={canvas.view}
            >
              <Button
                variant="ghost"
                aria-pressed={view === 'calendar'}
                onClick={() => setView('calendar')}
              >
                <CalendarDays size={16} aria-hidden="true" />
                {canvas.calendar}
              </Button>
              <Button
                variant="ghost"
                aria-pressed={view === 'agenda'}
                onClick={() => setView('agenda')}
              >
                <List size={16} aria-hidden="true" />
                {canvas.agenda}
              </Button>
            </div>
            <Button
              variant="primary"
              onClick={() => setAddingEvent(selectedDay)}
            >
              <Plus size={16} aria-hidden="true" />
              {t.addAppointment}
            </Button>
            <Button icon={ListTodo} onClick={() => setCreatingFor(selectedDay)}>
              {t.addTask}
            </Button>
          </div>
        }
      />
      {feedback && (
        <p className="form-feedback" role="status">
          {feedback}
        </p>
      )}
      {[
        { label: 'tasks' as const, result: planning },
        { label: 'appointments' as const, result: appointments },
        { label: 'routines' as const, result: habitData },
      ].map(({ label, result }) =>
        result.status === 'loading' ? (
          <p key={label} role="status">
            {t.loading[label]}
          </p>
        ) : result.status === 'error' ? (
          <div key={label} role="alert">
            <p>{actionErrorMessage(result.error)}</p>
            <Button onClick={result.retry}>{t.retry[label]}</Button>
          </div>
        ) : null,
      )}
      {view === 'calendar' && (
        <WeekCanvas
          days={days}
          selectedDay={selectedDay}
          today={today}
          zone={zone}
          events={events}
          tasks={orderedTasks(tasks)}
          onSelect={selectDay}
          onEdit={(event) => {
            void navigate(`/planner?event=${event.id}`);
          }}
        />
      )}
      <div className="agenda-caption">
        <span className="eyebrow">{canvas.selected}</span>
      </div>
      <div className="week-agenda" aria-labelledby="week-heading">
        {days.map((day) => (
          <PlannerDay
            key={day}
            day={day}
            today={today}
            selectedDay={selectedDay}
            zone={zone}
            tasks={tasks}
            events={events}
            habits={habits}
            completions={completions}
            allReady={allReady}
            rows={rows}
            onEditEvent={(event) => setEditingEvent({ event, zone })}
            onFeedback={setFeedback}
            onAddTask={() => {
              setPickedDay(day);
              setCreatingFor(day);
            }}
            onAddEvent={() => {
              setPickedDay(day);
              setAddingEvent(day);
            }}
          />
        ))}
      </div>
      {flexible.length > 0 && (
        <section className="task-section" aria-labelledby="flexible-heading">
          <h2 id="flexible-heading">{t.flexible}</h2>
          <p className="section-help">
            {t.flexibleBefore}
            <Link to="/habits">{t.habits}</Link>
            {t.flexibleAfter}
          </p>
          <ul className="planner-routines">
            {flexible.map((habit) => (
              <li key={habit.id}>
                <span>{habit.title}</span>
                <span className="field-help">
                  {t.daysRecorded(
                    weeklyCompletionCount(completions, habit.id, weekStart),
                    habit.schedule.kind === 'weekly_target'
                      ? habit.schedule.target
                      : 0,
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="section-help planner-routine-note">
        {t.routineNoteBefore}
        <Link to="/habits">{t.habits}</Link>
        {t.routineNoteAfter}
      </p>
      <details
        className="task-group planner-unscheduled"
        open={unscheduledOpen}
      >
        <summary
          onClick={(event) => {
            // Native toggle events are deferred; a live-query render can otherwise
            // restore the old open prop before React receives that event.
            event.preventDefault();
            setUnscheduledOpen((open) => !open);
          }}
        >
          {t.unscheduledTasks}
          {planning.status === 'ready' ? ` (${unscheduled.length})` : ''}
        </summary>
        <p className="section-help">{t.unscheduledHelp}</p>
        <Button onClick={() => setCreatingFor(undefined)}>
          {t.addUnscheduled}
        </Button>
        {planning.status !== 'ready' ? (
          <p className="compact-empty">
            {planning.status === 'loading'
              ? t.loadingUnscheduled
              : t.reloadUnscheduled}
          </p>
        ) : unscheduled.length ? (
          rows(unscheduled)
        ) : (
          <p className="compact-empty">{t.noUnscheduled}</p>
        )}
      </details>
      {editingEvent && (
        <EventEditor
          initial={editingEvent.event}
          date={
            localEventFields(editingEvent.event.startsAt, editingEvent.zone)
              .date
          }
          zone={editingEvent.zone}
          onClose={() => setEditingEvent(undefined)}
          onSaved={setFeedback}
        />
      )}
      {addingEvent && (
        <EventEditor
          date={addingEvent}
          zone={zone}
          onClose={() => setAddingEvent(undefined)}
          onSaved={setFeedback}
        />
      )}
      {creatingFor !== null && (
        <TaskEditor
          title={t.addTask}
          submitLabel={t.addTask}
          initial={{ title: '', scheduledDate: creatingFor }}
          onClose={() => setCreatingFor(null)}
          onSubmit={async (draft) => {
            await createTask(db, draft);
            taskUpdated(draft);
          }}
        />
      )}
    </div>
  );
}
