import { useState } from 'react';
import {
  MoreHorizontal,
  Check,
  History,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
} from 'lucide-react';
import {
  addCalendarDays,
  startOfWeek,
  formatCalendarDate,
} from '../../lib/dates';
import type { Habit, HabitCompletion } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useDatabase } from '../../app/providers/storage-context';
import { deleteHabit, setHabitArchived } from '../../db/repositories/habits';
import { useAction } from '../../lib/use-action';
import { HabitCompletionControl } from './HabitCompletionControl';
import { habitProgress, isHabitScheduled, scheduleLabel } from './habit-rules';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';
import { habitMessages } from './habit-messages';

export function HabitRow({
  habit,
  completions,
  date,
  today,
  manage = false,
  onEdit,
  onHistory,
  onFeedback,
}: {
  habit: Habit;
  completions: HabitCompletion[];
  date: string;
  today: string;
  manage?: boolean;
  onEdit?: () => void;
  onHistory?: () => void;
  onFeedback?: (message: string) => void;
}) {
  const db = useDatabase();
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  const t = useMessages(habitMessages);
  const common = useMessages(commonMessages);
  const completed = completions.some(
    (item) => item.habitId === habit.id && item.date === date,
  );
  const scheduled = isHabitScheduled(habit.schedule, date);
  const archived = habit.status === 'archived';
  const closeMenu = (element: HTMLElement) => {
    const details = element.closest('details');
    details?.removeAttribute('open');
    details?.querySelector('summary')?.focus();
  };
  return (
    <li
      className={`habit-row ${completed ? 'is-completed' : ''}`}
      aria-busy={action.pending}
    >
      <HabitCompletionControl
        habitId={habit.id}
        title={habit.title}
        date={date}
        completed={completed}
        disabled={archived || date > today || (!scheduled && !completed)}
      />
      <div className="task-copy">
        <span className="task-title">{habit.title}</span>
        {manage && habit.description && (
          <p className="task-description">{habit.description}</p>
        )}
        <p className="field-help">
          {manage || habit.schedule.kind !== 'daily'
            ? `${scheduleLabel(habit.schedule)} · `
            : ''}
          {completed
            ? t.completed
            : date > today
              ? t.futureDate
              : !scheduled
                ? t.notScheduledToday
                : t.notCompleted}
        </p>
        {(manage || habit.schedule.kind === 'weekly_target') && (
          <p className="field-help">
            {habitProgress(habit, completions, date)}
          </p>
        )}
        {action.error && (
          <p className="form-error" role="alert">
            {action.error}
          </p>
        )}
      </div>
      {manage && (
        <ol className="habit-week" aria-label={t.history}>
          {Array.from({ length: 7 }, (_, i) => {
            let day: string;
            try {
              day = addCalendarDays(startOfWeek(today), i);
            } catch {
              return null;
            }
            const recorded = completions.some(
              (item) => item.habitId === habit.id && item.date === day,
            );
            return (
              <li
                key={day}
                className={`${recorded ? 'is-recorded' : ''} ${day === today ? 'is-today' : ''} ${day > today ? 'is-future' : ''}`}
              >
                <span className="sr-only">
                  {formatCalendarDate(day, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short',
                  })}
                  :{' '}
                  {recorded
                    ? t.completed
                    : day > today
                      ? t.futureDate
                      : t.notRecorded}
                </span>
                <span aria-hidden="true">
                  {formatCalendarDate(day, { weekday: 'narrow' })}
                </span>
                <i aria-hidden="true">{recorded ? <Check size={13} /> : '·'}</i>
              </li>
            );
          })}
        </ol>
      )}
      {manage && (
        <details
          className="row-actions"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }
          }}
        >
          <summary aria-label={common.actionsFor(habit.title)}>
            <MoreHorizontal size={20} aria-hidden="true" />
          </summary>
          <div className="action-popover">
            <Button
              variant="ghost"
              icon={History}
              onClick={(event) => {
                closeMenu(event.currentTarget);
                onHistory?.();
              }}
            >
              {t.history}
            </Button>
            <Button
              variant="ghost"
              icon={Pencil}
              onClick={(event) => {
                closeMenu(event.currentTarget);
                onEdit?.();
              }}
            >
              {common.edit}
            </Button>
            <Button
              variant="ghost"
              icon={archived ? ArchiveRestore : Archive}
              disabled={action.pending}
              onClick={(event) => {
                closeMenu(event.currentTarget);
                void action
                  .run(() => setHabitArchived(db, habit.id, !archived))
                  .then((success) => {
                    if (success)
                      onFeedback?.(archived ? t.restored : t.archived);
                  });
              }}
            >
              {archived ? t.restoreHabit : t.archive}
            </Button>
            {archived && (
              <Button
                variant="ghost"
                icon={Trash2}
                className="error-text"
                onClick={(event) => {
                  closeMenu(event.currentTarget);
                  setDeleting(true);
                }}
              >
                {t.deletePermanently}
              </Button>
            )}
          </div>
        </details>
      )}
      {deleting && (
        <ConfirmDialog
          title={t.deleteTitle}
          description={t.deleteDescription(habit.title)}
          confirmLabel={t.deleteConfirm}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteHabit(db, habit.id);
            onFeedback?.(t.deleted);
          }}
        />
      )}
    </li>
  );
}
