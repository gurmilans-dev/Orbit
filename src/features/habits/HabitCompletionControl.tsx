import { useDatabase } from '../../app/providers/storage-context';
import { setHabitCompleted } from '../../db/repositories/habits';
import { formatCalendarDate } from '../../lib/dates';
import { useAction } from '../../lib/use-action';
import { useMessages } from '../../i18n/language-context';
import { habitMessages } from './habit-messages';

export function HabitCompletionControl({
  habitId,
  title,
  date,
  completed,
  disabled = false,
}: {
  habitId: string;
  title: string;
  date: string;
  completed: boolean;
  disabled?: boolean;
}) {
  const db = useDatabase();
  const action = useAction();
  const t = useMessages(habitMessages);
  return (
    <div className="habit-completion" aria-busy={action.pending}>
      <label className="completion-target">
        <input
          type="checkbox"
          checked={completed}
          disabled={disabled || action.pending}
          aria-label={t.toggle(
            completed,
            title,
            formatCalendarDate(date, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          )}
          onChange={() => {
            void action.run(() =>
              setHabitCompleted(db, habitId, date, !completed),
            );
          }}
        />
      </label>
      {action.error && (
        <p className="form-error" role="alert">
          {action.error}
        </p>
      )}
    </div>
  );
}
