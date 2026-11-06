import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { useStorage } from '../../app/providers/storage-context';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { DateJump } from '../../components/ui/DateJump';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDatabase } from '../../app/providers/storage-context';
import {
  readWeeklyReviewData,
  saveWeeklyReview,
  type WeeklyReviewData,
} from '../../db/repositories/weekly-reviews';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useLocalDay } from '../../lib/use-local-day';
import { useViewingTimeZone } from '../../lib/use-viewing-time-zone';
import { actionErrorMessage } from '../../lib/action-errors';
import {
  addCalendarDays,
  formatCalendarDate,
  formatCalendarRange,
  isCalendarDate,
  startOfWeek,
} from '../../lib/dates';
import { adjacentWeek } from '../planner/planner-rules';
import { scheduleLabel } from '../habits/habit-rules';
import { workStatusLabel } from '../direction/direction-rules';
import { ReflectionEditor } from './ReflectionEditor';
import { reviewHabitSummaries } from './review-rules';
import type { WeeklyReview } from '../../types/domain';
import { dateLocale } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { reviewMessages } from './review-messages';

export function ReviewPage() {
  const { state } = useStorage();
  const t = useMessages(reviewMessages);
  return (
    <>
      <PageHeader title={t.title} description={t.description} />
      {state.status === 'ready' ? (
        <ReviewContent />
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </>
  );
}
function ReviewContent() {
  const db = useDatabase();
  const t = useMessages(reviewMessages);
  const today = useLocalDay();
  const current = startOfWeek(today);
  const zone = useViewingTimeZone();
  const [browsing, setBrowsing] = useState<string>();
  const week = browsing ?? current;
  const result = useDatabaseQuery(
    useCallback(() => readWeeklyReviewData(db, week, zone), [db, week, zone]),
  );
  const [editor, setEditor] = useState<{
    week: string;
    initial: WeeklyReview | undefined;
  } | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState(false);
  const previous = adjacentWeek(week, -1);
  const next = adjacentWeek(week, 1);
  const move = (value?: string) => {
    setBrowsing(value);
    setFeedback('');
    setError(false);
  };
  return (
    <>
      <div
        className="week-toolbar review-week-toolbar"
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
            disabled={!next || next > current}
            onClick={() => {
              if (next && next <= current) move(next);
            }}
          />
        </div>
        <h2 className="review-week-range">
          {formatCalendarRange(week, addCalendarDays(week, 6))}
        </h2>
        {week !== current && (
          <Button
            variant="ghost"
            className="current-week-button"
            onClick={() => move()}
          >
            {t.currentWeek}
          </Button>
        )}
        <DateJump
          label={t.weekContaining}
          max={today}
          value={week}
          onChange={(date) => {
            try {
              if (!isCalendarDate(date) || date > today) throw new RangeError();
              const monday = startOfWeek(date);
              addCalendarDays(monday, 6);
              move(monday);
            } catch {
              setError(true);
            }
          }}
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {t.weekError}
        </p>
      )}
      <div className="review-week-meta">
        <p className="field-help">
          {week === current ? t.thisWeek : t.pastWeek} ·{' '}
          {t.completionTimesIn(zone)}
        </p>
      </div>
      {feedback && (
        <p className="form-feedback" role="status">
          {feedback}
        </p>
      )}
      {result.status === 'loading' && <p role="status">{t.loading}</p>}
      {result.status === 'error' && (
        <div role="alert">
          <p>{actionErrorMessage(result.error)}</p>
          <Button onClick={result.retry}>{t.tryLoadingAgain}</Button>
        </div>
      )}
      {result.status === 'ready' && (
        <div className="review-workspace">
          <section
            className="task-section reflection-panel"
            aria-labelledby="reflection-heading"
          >
            <div className="task-section-heading">
              <h2 id="reflection-heading">{t.yourReflection}</h2>
              <Button
                variant="primary"
                onClick={() => setEditor({ week, initial: result.data.review })}
              >
                {result.data.review ? t.editReflection : t.writeReflection}
              </Button>
            </div>
            {result.data.review ? (
              <>
                <dl className="reflection-notes">
                  {(
                    [
                      ['wins', t.wins],
                      ['challenges', t.challenges],
                      ['nextFocus', t.nextFocus],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <dt>{label}</dt>
                      <dd>{result.data.review?.[field] || t.noNote}</dd>
                    </div>
                  ))}
                </dl>
                <p className="field-help">{t.savedNote}</p>
              </>
            ) : (
              <p className="compact-empty">{t.noReflection}</p>
            )}
          </section>
          <div className="review-summary">
            <ReviewSummary data={result.data} week={week} zone={zone} />
          </div>
        </div>
      )}
      {editor && (
        <ReflectionEditor
          week={editor.week}
          initial={editor.initial}
          onClose={() => setEditor(null)}
          onSubmit={async (draft) => {
            await saveWeeklyReview(db, draft, editor.initial ?? null);
            setFeedback(
              t.saved(
                formatCalendarDate(editor.week, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }),
              ),
            );
          }}
        />
      )}
    </>
  );
}
function ReviewSummary({
  data,
  week,
  zone,
}: {
  data: WeeklyReviewData;
  week: string;
  zone: string;
}) {
  const t = useMessages(reviewMessages);
  const habits = reviewHabitSummaries(
    data.habits,
    data.completions,
    week,
    zone,
  );
  const projectIds = new Set(
    data.tasks.flatMap((task) => (task.projectId ? [task.projectId] : [])),
  );
  const projects = data.projects.filter(
    (item) => projectIds.has(item.id) || item.status === 'completed',
  );
  const goalIds = new Set(
    projects.flatMap((item) => (item.goalId ? [item.goalId] : [])),
  );
  const goals = data.goals.filter(
    (item) => goalIds.has(item.id) || item.status === 'completed',
  );
  return (
    <>
      <section className="task-section" aria-labelledby="review-tasks-heading">
        <h2 id="review-tasks-heading">{t.completedTasks(data.tasks.length)}</h2>
        <p className="section-help">{t.completedTasksHelp}</p>
        {data.tasks.length ? (
          <ul className="direction-list">
            {data.tasks.map((task) => (
              <li key={task.id} className="direction-row">
                <h3>{task.title}</h3>
                <p className="field-help">
                  {t.completedAt(
                    new Intl.DateTimeFormat(dateLocale(), {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: zone,
                    }).format(new Date(task.completedAt ?? '')),
                  )}
                </p>
                {task.projectId && (
                  <Link to={`/projects/${task.projectId}`}>
                    {t.viewProject}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="compact-empty">{t.noCompletedTasks}</p>
        )}
      </section>
      <section className="task-section" aria-labelledby="review-habits-heading">
        <h2 id="review-habits-heading">{t.habits}</h2>
        <p className="section-help">{t.habitsHelp}</p>
        {habits.length ? (
          <ul className="direction-list">
            {habits.map(({ habit, count, extra }) => (
              <li key={habit.id} className="direction-row">
                <h3>{habit.title}</h3>
                <p className="direction-status">
                  {t.daysRecorded(count)}
                  {habit.schedule.kind === 'weekly_target'
                    ? t.weeklyTarget(habit.schedule.target)
                    : ''}
                </p>
                <p className="field-help">
                  {t.currentSchedule(scheduleLabel(habit.schedule))}
                  {habit.status === 'archived' ? t.archivedNow : ''}
                  {extra ? t.extraDays(extra) : ''}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="compact-empty">{t.noRoutines}</p>
        )}
      </section>
      <section
        className="task-section"
        aria-labelledby="review-direction-heading"
      >
        <h2 id="review-direction-heading">{t.direction}</h2>
        <p className="section-help">{t.directionHelp}</p>
        {projects.length || goals.length ? (
          <ul className="direction-list">
            {goals.map((item) => (
              <li key={item.id} className="direction-row">
                <h3>
                  <Link to={`/goals/${item.id}`}>{item.title}</Link>
                </h3>
                <p className="field-help">
                  {t.goalNow(workStatusLabel(item.status, true))}
                </p>
              </li>
            ))}
            {projects.map((item) => (
              <li key={item.id} className="direction-row">
                <h3>
                  <Link to={`/projects/${item.id}`}>{item.title}</Link>
                </h3>
                <p className="field-help">
                  {t.projectNow(workStatusLabel(item.status))}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="compact-empty">{t.noDirection}</p>
        )}
      </section>
    </>
  );
}
