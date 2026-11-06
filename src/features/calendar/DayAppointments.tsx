import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { dayInterval, localEventFields } from '../../lib/event-time';
import type { CalendarEvent } from '../../types/domain';
import { useViewingTimeZone } from '../../lib/use-viewing-time-zone';
import { actionErrorMessage } from '../../lib/action-errors';
import { useCalendarEvents } from './use-calendar-events';
import { CalendarEventRow } from './CalendarEventRow';
import { EventEditor } from './EventEditor';
import { useMessages } from '../../i18n/language-context';
import { calendarMessages } from './calendar-messages';

export function DayAppointments({ date }: { date: string }) {
  const zone = useViewingTimeZone();
  const interval = dayInterval(date, zone);
  const result = useCalendarEvents(interval.start, interval.end);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{
    event: CalendarEvent;
    zone: string;
  }>();
  const [feedback, setFeedback] = useState('');
  const t = useMessages(calendarMessages);
  return (
    <section className="task-section" aria-labelledby="appointments-heading">
      <div className="task-section-heading">
        <h2 id="appointments-heading">{t.appointments}</h2>
        <Button onClick={() => setAdding(true)}>{t.add}</Button>
      </div>
      <p className="section-help">
        {t.timesIn(zone)} <Link to="/planner">{t.viewWeek}</Link>
      </p>
      {feedback && (
        <p role="status" className="form-feedback">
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
      {result.status === 'ready' &&
        (result.data.length ? (
          <ul className="event-list">
            {result.data.map((event) => (
              <CalendarEventRow
                key={event.id}
                event={event}
                zone={zone}
                onEdit={(event) => setEditing({ event, zone })}
                onFeedback={setFeedback}
              />
            ))}
          </ul>
        ) : (
          <p className="compact-empty">{t.noneForDay}</p>
        ))}
      {editing && (
        <EventEditor
          initial={editing.event}
          date={localEventFields(editing.event.startsAt, editing.zone).date}
          zone={editing.zone}
          onClose={() => setEditing(undefined)}
          onSaved={setFeedback}
        />
      )}
      {adding && (
        <EventEditor
          date={date}
          zone={zone}
          onClose={() => setAdding(false)}
          onSaved={setFeedback}
        />
      )}
    </section>
  );
}
