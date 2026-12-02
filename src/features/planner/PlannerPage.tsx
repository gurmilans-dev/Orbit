import { useCallback, useRef, useState } from 'react';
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
import { formatCalendarDate, startOfWeek } from '../../lib/dates';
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
import {
  CalendarDays,
  FileUp,
  List,
  ListTodo,
  Plus,
  Search,
} from 'lucide-react';
import { IcsImport } from '../calendar/ics/IcsImport';
import { icsMessages } from '../calendar/ics/ics-messages';
import { AppointmentSearch } from './AppointmentSearch';
import { appointmentSearchMessages } from './appointment-search-messages';
import {
  useNavigationPreferences,
  usePlannerSession,
} from '../../app/providers/navigation-context';
import { MonthCalendar, type DayCounts } from './MonthCalendar';
import { monthDates } from './month-rules';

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
          <PlannerWorkspace />
        </TaskEditorScope>
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </div>
  );
}

function PlannerWorkspace() {
  const navigate = useNavigate();
  const db = useDatabase();
  const planningQuery = useCallback(() => readPlanningData(db), [db]);
  const t = useMessages(plannerMessages);
  const canvas = useMessages(canvasMessages);
  const searchMessages = useMessages(appointmentSearchMessages);
  const importMessages = useMessages(icsMessages);
  const [importOpen, setImportOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const preferences = useNavigationPreferences();
  const [view, setView] = useState(preferences.getPlannerView);
  const today = useLocalDay();
  const zone = useViewingTimeZone();
  const { date: chosenDate, setDate } = usePlannerSession();
  const selectedDay = chosenDate ?? today;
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
  const visibleDays =
    view === 'month'
      ? monthDates(selectedDay).filter(
          (day): day is string => day !== undefined,
        )
      : days;
  const rangeStart = visibleDays[0] ?? selectedDay;
  const rangeEnd = visibleDays.at(-1) ?? selectedDay;
  const planning = useDatabaseQuery(planningQuery);
  const habitData = useHabitData();
  const appointments = useCalendarEvents(
    dayInterval(rangeStart, zone).start,
    dayInterval(rangeEnd, zone).end,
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
  const dayCounts: Record<string, DayCounts> = Object.fromEntries(
    visibleDays.map((day) => [
      day,
      {
        appointments:
          appointments.status === 'ready'
            ? eventsOnDay(events, day, zone).length
            : undefined,
        tasks:
          planning.status === 'ready'
            ? tasks.filter(
                (task) => task.scheduledDate === day && task.status === 'open',
              ).length
            : undefined,
      },
    ]),
  );
  function selectDay(day: string) {
    setDate(day);
    if (view === 'month') return;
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
      {feedback && (
        <p className="form-feedback" role="status">
          {feedback}
        </p>
      )}
      {searchOpen && (
        <AppointmentSearch
          zone={zone}
          onClose={() => {
            setSearchOpen(false);
            requestAnimationFrame(() => searchButton.current?.focus());
          }}
          onEdit={(event) => setEditingEvent({ event, zone })}
          onFeedback={setFeedback}
          onShowInPlanner={(event) => {
            const date = localEventFields(event.startsAt, zone).date;
            setDate(date);
            setSearchOpen(false);
            requestAnimationFrame(() => {
              const day = document.getElementById(`planner-day-${date}`);
              day?.focus({ preventScroll: true });
              day?.scrollIntoView({ block: 'start' });
            });
          }}
        />
      )}
      <div hidden={searchOpen}>
        <WeekControls
          weekStart={weekStart}
          selectedDay={selectedDay}
          today={today}
          zone={zone}
          month={view === 'month'}
          dayCounts={dayCounts}
          onMoveWeek={setDate}
          onSelectDay={selectDay}
          onCurrentWeek={() => {
            setDate(undefined);
          }}
          actions={
            <div className="planner-actions">
              <div className="planner-browse-controls">
                <div
                  className="planner-view-switch"
                  role="group"
                  aria-label={canvas.view}
                >
                  <Button
                    variant="ghost"
                    aria-pressed={view === 'calendar'}
                    onClick={() => {
                      setView('calendar');
                      preferences.setPlannerView('calendar');
                    }}
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    {canvas.calendar}
                  </Button>
                  <Button
                    variant="ghost"
                    aria-pressed={view === 'agenda'}
                    onClick={() => {
                      setView('agenda');
                      preferences.setPlannerView('agenda');
                    }}
                  >
                    <List size={16} aria-hidden="true" />
                    {canvas.agenda}
                  </Button>
                  <Button
                    variant="ghost"
                    aria-pressed={view === 'month'}
                    onClick={() => {
                      setView('month');
                      preferences.setPlannerView('month');
                    }}
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    {t.month}
                  </Button>
                </div>
                <Button
                  ref={searchButton}
                  icon={Search}
                  className="planner-search-button"
                  aria-label={searchMessages.search}
                  title={searchMessages.search}
                  onClick={() => {
                    setFeedback('');
                    setSearchOpen(true);
                  }}
                >
                  <span className="planner-search-label">
                    {searchMessages.search}
                  </span>
                </Button>
                <Button
                  icon={FileUp}
                  className="planner-search-button"
                  aria-label={importMessages.open}
                  title={importMessages.open}
                  onClick={() => setImportOpen(true)}
                >
                  <span className="planner-search-label">
                    {importMessages.open}
                  </span>
                </Button>
              </div>
              <Button
                variant="primary"
                onClick={() => setAddingEvent(selectedDay)}
              >
                <Plus size={16} aria-hidden="true" />
                {t.addAppointment}
              </Button>
              <Button
                icon={ListTodo}
                onClick={() => setCreatingFor(selectedDay)}
              >
                {t.addTask}
              </Button>
            </div>
          }
        />
        {preferences.viewFeedback === 'unsaved' && (
          <p className="form-error" role="alert">
            {t.viewUnsaved}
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
        {view !== 'month' && (
          <div className="agenda-caption">
            <span className="eyebrow">{canvas.selected}</span>
          </div>
        )}
        <div className={view === 'month' ? 'month-workspace' : undefined}>
          {view === 'month' && (
            <MonthCalendar
              date={selectedDay}
              today={today}
              counts={dayCounts}
              onSelect={selectDay}
            />
          )}
          <div className="week-agenda" aria-labelledby="week-heading">
            {(view === 'month' ? [selectedDay] : days).map((day) => (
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
                appointmentsReady={appointments.status === 'ready'}
                tasksReady={planning.status === 'ready'}
                showEmptyAppointments={view === 'month'}
                showAddActions={view !== 'month'}
                rows={rows}
                onEditEvent={(event) => setEditingEvent({ event, zone })}
                onFeedback={setFeedback}
                onAddTask={() => {
                  setDate(day);
                  setCreatingFor(day);
                }}
                onAddEvent={() => {
                  setDate(day);
                  setAddingEvent(day);
                }}
              />
            ))}
          </div>
        </div>
        {view !== 'month' && flexible.length > 0 && (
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
      </div>
      {importOpen && (
        <IcsImport
          key={db.name}
          zone={zone}
          onClose={() => setImportOpen(false)}
          onImported={(message, date) => {
            setFeedback(message);
            if (date) setDate(date);
          }}
        />
      )}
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
