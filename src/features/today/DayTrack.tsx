import { type CSSProperties } from 'react';
import { dayInterval } from '../../lib/event-time';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/Button';
import { ArrowUpRight, Clock3 } from 'lucide-react';
import { defineMessages } from '../../i18n/active';
import { useNow } from '../../lib/use-now';
import { useViewingTimeZone } from '../../lib/use-viewing-time-zone';
import { useCalendarEvents } from '../calendar/use-calendar-events';
import { buildDayTrack, nextUp } from './day-track';
import { useMessages } from '../../i18n/language-context';
import { todayMessages } from './today-messages';

const messages = defineMessages(
  { timeline: 'Day timeline', view: 'View appointment' },
  { timeline: 'Timeline del giorno', view: 'Vedi appuntamento' },
);

/**
 * A glanceable line for one local day: elapsed time, appointments and “now”.
 * The drawing is decorative; the summary sentence and the Appointments list
 * carry the same information as text.
 */
export function DayTrack({
  date,
  today,
  progress,
}: {
  date: string;
  today: string;
  progress?: string | undefined;
}) {
  const zone = useViewingTimeZone();
  const t = useMessages(todayMessages).track;
  const ui = useMessages(messages);
  const navigate = useNavigate();
  const interval = dayInterval(date, zone);
  const result = useCalendarEvents(interval.start, interval.end);
  const now = useNow();
  const events = result.status === 'ready' ? result.data : [];
  const model = buildDayTrack(events, date, zone, now);
  const upcoming = date === today ? nextUp(events, zone, now) : undefined;
  const count = events.length;
  const sorted = [...events].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  );
  const focused =
    date === today
      ? (sorted.find(
          (event) =>
            Date.parse(event.startsAt) <= now && Date.parse(event.endsAt) > now,
        ) ?? sorted.find((event) => Date.parse(event.startsAt) > now))
      : undefined;

  return (
    <section className="day-track" aria-label={t.label}>
      <div className="day-track-top">
        <Clock3 size={18} aria-hidden="true" />
        <p className="day-track-summary">
          {result.status === 'loading' ? (
            t.reading
          ) : result.status === 'error' ? (
            t.failed
          ) : upcoming?.kind === 'current' ? (
            <>
              {t.now} <strong>{upcoming.title}</strong>
              {t.until(upcoming.until)}
            </>
          ) : upcoming?.kind === 'next' ? (
            <>
              {t.next} <strong>{upcoming.title}</strong>
              {t.at(upcoming.at)}{' '}
              <span className={upcoming.soon ? 'is-soon' : undefined}>
                · {upcoming.relative}
              </span>
              .
            </>
          ) : count ? (
            date === today ? (
              t.noMoreToday
            ) : (
              t.planned(count)
            )
          ) : (
            t.none
          )}
          {progress ? ` ${progress}` : ''}
        </p>
        {focused && (
          <Button
            variant="ghost"
            aria-label={ui.view}
            onClick={() => {
              void navigate(`?event=${focused.id}`);
            }}
          >
            <span>{ui.view}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Button>
        )}
      </div>
      <details className="day-track-details">
        <summary>{ui.timeline}</summary>
        <div className="track" aria-hidden="true">
          <span className="track-line" />
          {date <= today && (
            <span
              className="track-elapsed"
              style={{ width: `${date < today ? 100 : model.elapsed}%` }}
            />
          )}
          {model.segments.map((segment) => (
            <span key={segment.id}>
              {segment.lane === 0 && (
                <span
                  className={`track-label is-${segment.timing}`}
                  style={{
                    left: `${segment.left}%`,
                    maxWidth: `max(${segment.width}%, 3rem)`,
                  }}
                >
                  {segment.title}
                </span>
              )}
              <span
                className={`track-event is-${segment.timing}`}
                style={
                  {
                    left: `${segment.left}%`,
                    width: `${segment.width}%`,
                    '--lane': segment.lane,
                  } as CSSProperties
                }
              />
            </span>
          ))}
          {date === today && model.now !== undefined && (
            <span className="track-now" style={{ left: `${model.now}%` }} />
          )}
          {model.hours.map((hour) => (
            <span
              key={hour.label}
              className="track-hour"
              style={{ left: `${hour.left}%` }}
            >
              {hour.label}
            </span>
          ))}
        </div>
      </details>
    </section>
  );
}
