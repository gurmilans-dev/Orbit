import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { actionErrorMessage } from '../../lib/action-errors';
import { useHabitData } from './use-habit-data';
import { isHabitRelevant } from './habit-rules';
import { HabitRow } from './HabitRow';
import { useMessages } from '../../i18n/language-context';
import { habitMessages } from './habit-messages';

export function DailyRituals({ date, today }: { date: string; today: string }) {
  const result = useHabitData();
  const t = useMessages(habitMessages);
  const habits =
    result.status === 'ready'
      ? result.data.habits.filter((habit) => isHabitRelevant(habit, date))
      : [];
  return (
    <section className="task-section" aria-labelledby="rituals-heading">
      <div className="task-section-heading">
        <h2 id="rituals-heading">{t.rituals}</h2>
        <Link className="text-link" to="/habits">
          {t.manage}
        </Link>
      </div>
      {date !== today && (
        <p className="section-help">
          {t.currentScheduleNote}
          {date > today ? t.futureNote : ''}
        </p>
      )}
      {result.status === 'loading' && <p role="status">{t.loadingRituals}</p>}
      {result.status === 'error' && (
        <div role="alert">
          <p>{actionErrorMessage(result.error)}</p>
          <Button onClick={result.retry}>{t.tryLoadingAgain}</Button>
        </div>
      )}
      {result.status === 'ready' &&
        (habits.length ? (
          <ul className="habit-list">
            {habits.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                completions={result.data.completions}
                date={date}
                today={today}
              />
            ))}
          </ul>
        ) : (
          <p className="compact-empty">
            {result.data.habits.some((habit) => habit.status === 'active')
              ? t.noRituals
              : t.noHabits}
          </p>
        ))}
    </section>
  );
}
