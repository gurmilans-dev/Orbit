import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  CircleCheck,
  ListTodo,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  CollectionSearch,
  SearchEmpty,
} from '../../components/ui/CollectionSearch';
import { useDatabase } from '../../app/providers/storage-context';
import { readPlanningData } from '../../db/repositories/daily-plans';
import {
  createTask,
  setTaskCompleted,
  setTaskFavorite,
} from '../../db/repositories/tasks';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { actionErrorMessage } from '../../lib/action-errors';
import { formatCalendarDate, isCalendarDate } from '../../lib/dates';
import { matchesSearch } from '../../lib/collection-search';
import { useMessages } from '../../i18n/language-context';
import type { Task } from '../../types/domain';
import { TaskEditor } from '../tasks/TaskEditor';
import { TaskRow } from '../tasks/TaskRow';
import { DayAppointments } from '../calendar/DayAppointments';
import { DailyRituals } from '../habits/DailyRituals';
import { InboxGlance } from '../inbox/InboxGlance';
import { DayTrack } from './DayTrack';
import { DaySwitcher } from './DaySwitcher';
import { todayMessages } from './today-messages';
import { taskViews, workspaceTasks, type TaskView } from './task-workspace';
const viewIcons = {
  day: CalendarDays,
  all: ListTodo,
  favorites: Star,
  completed: CircleCheck,
};

export function TaskWorkspace({ today }: { today: string }) {
  const db = useDatabase();
  const t = useMessages(todayMessages);
  const [chosenDay, setChosenDay] = useState<string>();
  const [view, setView] = useState<TaskView>('day');
  const [search, setSearch] = useState('');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [adding, setAdding] = useState(false);
  const [addedFor, setAddedFor] = useState<string>();
  const day = chosenDay ?? today;
  const query = useCallback(() => readPlanningData(db), [db]);
  const result = useDatabaseQuery(query);
  const tasks = result.status === 'ready' ? result.data.tasks : [];
  const visible = workspaceTasks(tasks, day, today, view, search);
  const counts = Object.fromEntries(
    taskViews.map((id) => [id, workspaceTasks(tasks, day, today, id).length]),
  );
  const cancelled = tasks.filter(
    (task) =>
      task.status === 'cancelled' &&
      matchesSearch(search, task.title, task.description),
  );
  const activeFilter = useRef<HTMLButtonElement>(null);
  const mobileView = useRef<HTMLSelectElement>(null);
  const optionsToggle = useRef<HTMLButtonElement>(null);
  const focusRequest = useRef<{
    id: string;
    kind: 'favorite' | 'completion';
    value: boolean;
    nextId: string | undefined;
  } | null>(null);
  useEffect(() => {
    const request = focusRequest.current;
    if (!request || result.status !== 'ready') return;
    const current = result.data.tasks.find((task) => task.id === request.id);
    if (
      !current ||
      (request.kind === 'favorite'
        ? Boolean(current.favorite)
        : current.status === 'completed') !== request.value
    )
      return;
    const selector =
      request.kind === 'favorite'
        ? '.favorite-toggle'
        : 'input[type="checkbox"]';
    const own = document.querySelector<HTMLElement>(
      `[data-task-id="${request.id}"] ${selector}`,
    );
    const next = request.nextId
      ? document.querySelector<HTMLElement>(
          `[data-task-id="${request.nextId}"] input[type="checkbox"]`,
        )
      : null;
    const fallback = activeFilter.current?.getClientRects().length
      ? activeFilter.current
      : mobileView.current;
    (own ?? next ?? fallback)?.focus({ preventScroll: true });
    focusRequest.current = null;
  }, [result]);
  async function changeTask(
    id: string,
    value: boolean,
    kind: 'favorite' | 'completion',
  ) {
    const index = visible.findIndex((task) => task.id === id);
    const nextId = visible[index + 1]?.id ?? visible[index - 1]?.id;
    focusRequest.current = { id, value, kind, nextId };
    try {
      if (kind === 'favorite') await setTaskFavorite(db, id, value);
      else {
        await setTaskCompleted(db, id, value);
        setAddedFor(undefined);
        setFeedback(value ? t.taskCompleted : t.taskReopened);
      }
    } catch (cause) {
      focusRequest.current = null;
      throw cause;
    }
  }
  function chooseDate(date: string) {
    setChosenDay(date === today ? undefined : date);
    setView('day');
  }
  function notify(message: string) {
    setAddedFor(undefined);
    setFeedback(message);
  }
  const rows = (items: Task[]) => (
    <ul className="task-list">
      {items.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          today={today}
          showScheduledDate={view !== 'day' || task.scheduledDate !== day}
          onFavoriteChange={(id, value) => changeTask(id, value, 'favorite')}
          onCompletionChange={(id, value) =>
            changeTask(id, value, 'completion')
          }
          onDeleted={() => notify(t.taskDeleted)}
          onMoved={() => notify(t.taskMoved)}
        />
      ))}
    </ul>
  );
  const labels = {
    day: day === today ? t.today : t.plannedDay,
    all: t.allTasks,
    favorites: t.favorites,
    completed: t.completedView,
  };
  const help = {
    day: day === today ? t.dayHelp : t.plannedHelp,
    all: t.allHelp,
    favorites: t.favoritesHelp,
    completed: t.completedHelp,
  };
  const empty = {
    day: t.noActivities,
    all: t.noOpenTasks,
    favorites: t.noFavorites,
    completed: t.noCompleted,
  };
  return (
    <>
      {adding && (
        <TaskEditor
          title={t.addTask}
          submitLabel={t.addTask}
          initial={{ title: '', scheduledDate: day }}
          onClose={() => setAdding(false)}
          onSubmit={async (draft) => {
            await createTask(db, draft);
            setAddedFor(draft.scheduledDate);
            setFeedback(
              draft.scheduledDate === day
                ? t.taskAdded
                : draft.scheduledDate
                  ? t.taskAddedFor(
                      formatCalendarDate(draft.scheduledDate, {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }),
                    )
                  : t.taskAddedUnscheduled,
            );
            if (!draft.scheduledDate) setView('all');
          }}
        />
      )}
      <section className="today-task-workspace" aria-labelledby="tasks-heading">
        <div className="task-workspace-heading">
          <Button
            variant="primary"
            className="day-toolbar-action"
            icon={Plus}
            aria-label={t.addTask}
            onClick={() => setAdding(true)}
          >
            <span className="task-add-desktop">{t.addTask}</span>
            <span className="task-add-mobile">{t.addShort}</span>
          </Button>
          <label className="task-mobile-view">
            <span className="sr-only">{t.taskViews}</span>
            <select
              ref={mobileView}
              value={view}
              aria-describedby="task-view-help"
              onChange={(event) => {
                const next = taskViews.find((id) => id === event.target.value);
                if (next) setView(next);
              }}
            >
              {taskViews.map((id) => (
                <option key={id} value={id}>
                  {labels[id]} ({counts[id]})
                </option>
              ))}
            </select>
          </label>
          <Button
            ref={optionsToggle}
            className="task-options-toggle"
            variant="ghost"
            icon={optionsOpen ? X : Search}
            aria-label={optionsOpen ? t.closeOptions : t.searchAndDate}
            title={optionsOpen ? t.closeOptions : t.searchAndDate}
            aria-expanded={optionsOpen}
            aria-controls="task-view-options"
            onClick={() => setOptionsOpen(!optionsOpen)}
          />
          <div
            id="task-view-options"
            className="task-view-options"
            data-open={optionsOpen}
            onKeyDown={(event) => {
              if (
                event.key === 'Escape' &&
                optionsToggle.current?.getClientRects().length
              ) {
                event.preventDefault();
                setOptionsOpen(false);
                optionsToggle.current?.focus();
              }
            }}
          >
            <div className="day-toolbar">
              <label className="form-field">
                <span className="task-date-label">{t.planFor}</span>
                <input
                  type="date"
                  min="0001-01-01"
                  max="9999-12-31"
                  value={day}
                  required
                  onChange={(event) => {
                    if (isCalendarDate(event.target.value))
                      chooseDate(event.target.value);
                  }}
                />
              </label>
              {chosenDay && (
                <Button variant="ghost" onClick={() => chooseDate(today)}>
                  {t.today}
                </Button>
              )}
              {day !== today && (
                <p className="sr-only">
                  {t.planning(
                    formatCalendarDate(day, {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    }),
                  )}
                </p>
              )}
            </div>
            <DaySwitcher day={day} today={today} onChange={chooseDate} />
            <CollectionSearch value={search} onChange={setSearch} />
          </div>
        </div>
        {(search.trim() || chosenDay) && (
          <div className="task-mobile-applied">
            {chosenDay && (
              <Button
                variant="ghost"
                icon={CalendarDays}
                onClick={() => {
                  chooseDate(today);
                  mobileView.current?.focus({ preventScroll: true });
                }}
              >
                {formatCalendarDate(day, { day: 'numeric', month: 'short' })}
                <X size={14} aria-hidden="true" />
                <span className="sr-only">{t.returnToday}</span>
              </Button>
            )}
            {search.trim() && (
              <Button
                variant="ghost"
                icon={Search}
                onClick={() => {
                  setSearch('');
                  mobileView.current?.focus({ preventScroll: true });
                }}
              >
                <span className="task-search-term">{search}</span>
                <X size={14} aria-hidden="true" />
                <span className="sr-only">{t.clearSearch}</span>
              </Button>
            )}
          </div>
        )}
        <p id="task-view-help" className="sr-only">
          {help[view]}
        </p>
        <div
          className="task-view-filters"
          role="group"
          aria-label={t.taskViews}
          aria-describedby="task-view-help"
        >
          {taskViews.map((id) => (
            <Button
              key={id}
              icon={viewIcons[id]}
              ref={view === id ? activeFilter : undefined}
              variant="ghost"
              aria-pressed={view === id}
              onClick={() => setView(id)}
            >
              <span className="task-view-label">{labels[id]}</span>
              <span className="task-view-count" aria-hidden="true">
                {counts[id]}
              </span>
            </Button>
          ))}
        </div>
        {feedback && (
          <div className="form-feedback">
            <p role="status">{feedback}</p>
            {addedFor && addedFor !== day && (
              <Button
                variant="ghost"
                onClick={() => {
                  chooseDate(addedFor);
                  setAddedFor(undefined);
                }}
              >
                {t.viewPlannedDay}
              </Button>
            )}
          </div>
        )}
        {result.status === 'loading' && <p role="status">{t.loading}</p>}
        {result.status === 'error' && (
          <div role="alert">
            <p>{actionErrorMessage(result.error)}</p>
            <Button onClick={result.retry}>{t.tryLoadingAgain}</Button>
          </div>
        )}
        {result.status === 'ready' && (
          <p className="sr-only" role="status">
            {t.taskResults(visible.length)}
          </p>
        )}
        {result.status === 'ready' &&
          (visible.length ? (
            rows(visible)
          ) : search.trim() ? (
            <SearchEmpty />
          ) : (
            <div className="task-workspace-empty">
              {view === 'favorites' ? (
                <Star size={24} aria-hidden="true" />
              ) : (
                <ListTodo size={24} aria-hidden="true" />
              )}
              <p>{empty[view]}</p>
              {view === 'favorites' && (
                <Button onClick={() => setView('all')}>{t.browseTasks}</Button>
              )}
            </div>
          ))}
        {view === 'completed' && cancelled.length > 0 && (
          <details className="task-group">
            <summary>{t.cancelled(cancelled.length)}</summary>
            {rows(cancelled)}
          </details>
        )}
      </section>
      <details className="today-context">
        <summary>
          <span>{t.alsoToday}</span>
          <span className="field-help">{t.alsoTodayHelp}</span>
        </summary>
        <DayTrack date={day} today={today} />
        <div className="today-context-grid">
          <DayAppointments date={day} />
          <DailyRituals date={day} today={today} />
          {day === today && <InboxGlance />}
        </div>
      </details>
    </>
  );
}
