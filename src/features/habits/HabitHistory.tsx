import type { Habit, HabitCompletion } from '../../types/domain';
import { Dialog } from '../../components/ui/Dialog';
import { formatCalendarDate } from '../../lib/dates';
import { HabitCompletionControl } from './HabitCompletionControl';
import {
  habitProgress,
  isHabitScheduled,
  recentHabitDates,
  scheduleLabel,
} from './habit-rules';
import { useMessages } from '../../i18n/language-context';
import { habitMessages } from './habit-messages';

export function HabitHistory({
  habit,
  completions,
  today,
  onClose,
}: {
  habit: Habit;
  completions: HabitCompletion[];
  today: string;
  onClose: () => void;
}) {
  const t = useMessages(habitMessages);
  const completedDates = new Set(
    completions
      .filter((item) => item.habitId === habit.id)
      .map((item) => item.date),
  );
  return (
    <Dialog title={t.historyTitle(habit.title)} onClose={onClose}>
      <p>{habitProgress(habit, completions, today)}</p>
      <p className="field-help">
        {scheduleLabel(habit.schedule)} · {t.weeksStartMonday}
      </p>
      <p className="history-explanation field-help">{t.historyExplanation}</p>
      {habit.status === 'archived' && (
        <p className="field-help">{t.archivedReadOnly}</p>
      )}
      <ul className="habit-history-list">
        {recentHabitDates(today).map((date) => {
          const completed = completedDates.has(date);
          const scheduled = isHabitScheduled(habit.schedule, date);
          return (
            <li className="habit-history-row" key={date}>
              <HabitCompletionControl
                habitId={habit.id}
                title={habit.title}
                date={date}
                completed={completed}
                disabled={habit.status === 'archived'}
              />
              <div>
                <time dateTime={date}>
                  {formatCalendarDate(date, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {date === today ? t.todaySuffix : ''}
                </time>
                <p className="field-help">
                  {completed ? t.completed : t.notRecorded} ·{' '}
                  {habit.schedule.kind === 'weekly_target'
                    ? t.flexibleDay
                    : scheduled
                      ? t.scheduled
                      : t.notScheduled}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
