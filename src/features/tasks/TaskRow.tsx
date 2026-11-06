import { useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  CircleAlert,
  CircleSlash,
  Clock3,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2,
  Unlink,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import type { Task, TaskDraft } from '../../types/domain';
import { useDatabase } from '../../app/providers/storage-context';
import {
  deleteTask,
  setTaskCompleted,
  setTaskFavorite,
  updateTask,
} from '../../db/repositories/tasks';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAction } from '../../lib/use-action';
import { formatCalendarDate } from '../../lib/dates';
import { useTaskEditor } from './task-editor-context';
import { TaskProjectLink } from './TaskProjectLink';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { taskMessages } from './task-messages';

export function TaskRow({
  task,
  today,
  onDeleted,
  onMoved,
  onFavoriteChange,
  onCompletionChange,
  onUpdated,
  showProject = true,
  showScheduledDate = false,
}: {
  task: Task;
  today: string;
  onDeleted: () => void;
  onMoved?: () => void;
  onFavoriteChange?: (id: string, favorite: boolean) => Promise<void>;
  onCompletionChange?: (id: string, completed: boolean) => Promise<void>;
  onUpdated?: (draft: TaskDraft) => void;
  showProject?: boolean;
  showScheduledDate?: boolean;
}) {
  const db = useDatabase();
  const editTask = useTaskEditor();
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  const t = useMessages(taskMessages);
  const common = useMessages(commonMessages);
  const completed = task.status === 'completed';
  const overdue =
    task.status === 'open' && Boolean(task.dueDate && task.dueDate < today);
  const dueToday = task.status === 'open' && task.dueDate === today;
  const closeMenu = (element: HTMLElement) => {
    const details = element.closest('details');
    details?.removeAttribute('open');
    details?.querySelector('summary')?.focus();
  };
  return (
    <li
      className={`task-row ${completed ? 'is-completed' : ''}`}
      data-task-id={task.id}
      aria-busy={action.pending}
    >
      <label className="completion-target">
        <input
          type="checkbox"
          checked={task.status !== 'open'}
          disabled={action.pending}
          aria-label={t.toggle(task.status === 'open', task.title)}
          onChange={() => {
            void action.run(() =>
              onCompletionChange
                ? onCompletionChange(task.id, task.status === 'open')
                : setTaskCompleted(db, task.id, task.status === 'open'),
            );
          }}
        />
      </label>
      <div className="task-copy">
        <span className="task-title">{task.title}</span>
        {task.description && (
          <p className="task-description">{task.description}</p>
        )}
        {showProject && task.projectId && (
          <TaskProjectLink projectId={task.projectId} />
        )}
        <div className="task-metadata">
          {task.status === 'cancelled' && (
            <StatusBadge icon={CircleSlash}>{t.cancelled}</StatusBadge>
          )}
          <PriorityBadge task={task} />
          {showScheduledDate && !task.scheduledDate && (
            <StatusBadge icon={CalendarOff} plain>
              {t.unscheduled}
            </StatusBadge>
          )}
          {task.scheduledDate &&
            (showScheduledDate || task.scheduledDate < today) && (
              <span className="metadata-date">
                <CalendarDays size={14} aria-hidden="true" />
                {t.planned(
                  formatCalendarDate(task.scheduledDate, {
                    day: 'numeric',
                    month: 'short',
                  }),
                )}
              </span>
            )}
          {task.dueDate && (
            <StatusBadge
              icon={overdue ? CircleAlert : Clock3}
              tone={overdue ? 'danger' : dueToday ? 'warning' : 'neutral'}
              plain={!overdue && !dueToday}
              className={overdue ? 'deadline-missed' : ''}
            >
              {t.due(
                formatCalendarDate(task.dueDate, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }),
              )}
              {overdue ? t.deadlinePassed : ''}
            </StatusBadge>
          )}
        </div>
        {action.error && (
          <p role="alert" className="form-error">
            {action.error}
          </p>
        )}
      </div>
      {task.status !== 'cancelled' && (
        <Button
          variant="ghost"
          className={`icon-button favorite-toggle ${task.favorite ? 'is-selected' : ''}`}
          aria-label={t.favoriteToggle(Boolean(task.favorite), task.title)}
          aria-pressed={Boolean(task.favorite)}
          disabled={action.pending}
          onClick={() => {
            void action.run(() =>
              onFavoriteChange
                ? onFavoriteChange(task.id, !task.favorite)
                : setTaskFavorite(db, task.id, !task.favorite),
            );
          }}
        >
          <Star
            size={18}
            aria-hidden="true"
            fill={task.favorite ? 'currentColor' : 'none'}
          />
        </Button>
      )}
      <details
        className="row-actions"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
          }
        }}
      >
        <summary aria-label={common.actionsFor(task.title)}>
          <MoreHorizontal size={20} aria-hidden="true" />
        </summary>
        <div className="action-popover">
          <Button
            variant="ghost"
            icon={Pencil}
            onClick={(event) => {
              closeMenu(event.currentTarget);
              editTask(task, onUpdated);
            }}
          >
            {common.edit}
          </Button>
          <Button
            variant="ghost"
            icon={CalendarClock}
            onClick={(event) => {
              closeMenu(event.currentTarget);
              editTask(task, onUpdated);
            }}
          >
            {t.reschedule}
          </Button>
          {task.status === 'open' && task.scheduledDate !== today && (
            <Button
              variant="ghost"
              icon={CalendarCheck}
              disabled={action.pending}
              onClick={(event) => {
                closeMenu(event.currentTarget);
                void action
                  .run(() => updateTask(db, task.id, { scheduledDate: today }))
                  .then((success) => {
                    if (success) onMoved?.();
                  });
              }}
            >
              {t.moveToToday}
            </Button>
          )}
          {task.projectId && (
            <Button
              variant="ghost"
              icon={Unlink}
              disabled={action.pending}
              onClick={(event) => {
                closeMenu(event.currentTarget);
                void action
                  .run(() => updateTask(db, task.id, { projectId: undefined }))
                  .then((saved) => {
                    if (saved) onUpdated?.({ ...task, projectId: undefined });
                  });
              }}
            >
              {t.removeFromProject}
            </Button>
          )}
          <Button
            variant="ghost"
            icon={Trash2}
            className="error-text"
            onClick={(event) => {
              closeMenu(event.currentTarget);
              setDeleting(true);
            }}
          >
            {common.delete}
          </Button>
        </div>
      </details>
      {deleting && (
        <ConfirmDialog
          title={t.deleteTitle}
          description={t.deleteDescription(task.title)}
          confirmLabel={t.deleteConfirm}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteTask(db, task.id);
            onDeleted();
          }}
        />
      )}
    </li>
  );
}
