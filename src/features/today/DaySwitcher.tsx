import {
  addCalendarDays,
  formatCalendarDate,
  startOfWeek,
} from '../../lib/dates';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';

const messages = defineMessages(
  { label: 'Daily navigation', open: 'View day' },
  { label: 'Navigazione giornaliera', open: 'Vai al giorno' },
);

export function DaySwitcher({
  day,
  today,
  onChange,
}: {
  day: string;
  today: string;
  onChange: (day: string) => void;
}) {
  const t = useMessages(messages);
  const monday = startOfWeek(day);
  const days = Array.from({ length: 7 }, (_, i) => {
    try {
      return addCalendarDays(monday, i);
    } catch {
      return null;
    }
  });
  return (
    <nav className="day-switcher" aria-label={t.label}>
      {days.map(
        (date) =>
          date && (
            <button
              type="button"
              key={date}
              aria-label={`${t.open}: ${formatCalendarDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}`}
              aria-current={date === today ? 'date' : undefined}
              aria-pressed={date === day}
              onClick={() => onChange(date)}
            >
              <span>{formatCalendarDate(date, { weekday: 'short' })}</span>
              <strong>{formatCalendarDate(date, { day: 'numeric' })}</strong>
              <i aria-hidden="true" />
            </button>
          ),
      )}
    </nav>
  );
}
