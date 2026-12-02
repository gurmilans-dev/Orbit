import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useDatabase } from '../../app/providers/storage-context';
import { readSearchableCalendarEvents } from '../../db/repositories/calendar-events';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useMessages } from '../../i18n/language-context';
import { Button } from '../../components/ui/Button';
import { CollectionSearch } from '../../components/ui/CollectionSearch';
import { CalendarEventRow } from '../calendar/CalendarEventRow';
import type { CalendarEvent } from '../../types/domain';
import { appointmentSearchMessages } from './appointment-search-messages';
import {
  indexAppointments,
  normalizeAppointmentSearch,
  searchAppointments,
  type AppointmentSearchPeriod,
} from './appointment-search-rules';

function useSearchTime() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      timer = setInterval(() => setNow(Date.now()), 60_000);
    };
    const update = () => {
      clearInterval(timer);
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
        start();
      }
    };
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
    };
  }, []);
  return now;
}

export function AppointmentSearch({
  zone,
  onClose,
  onEdit,
  onFeedback,
  onShowInPlanner,
}: {
  zone: string;
  onClose: () => void;
  onEdit: (event: CalendarEvent) => void;
  onFeedback: (message: string) => void;
  onShowInPlanner: (event: CalendarEvent) => void;
}) {
  const t = useMessages(appointmentSearchMessages);
  const db = useDatabase();
  const root = useRef<HTMLElement>(null);
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  const [period, setPeriod] = useState<AppointmentSearchPeriod>('all');
  const [limit, setLimit] = useState(50);
  const now = useSearchTime();
  const active = text.trim().length > 0;
  const read = useCallback(
    () => (active ? readSearchableCalendarEvents(db) : Promise.resolve([])),
    [db, active],
  );
  const result = useDatabaseQuery(read);
  const data = result.status === 'ready' ? result.data : undefined;
  const index = useMemo(() => indexAppointments(data ?? []), [data]);
  const groups = useMemo(
    () => searchAppointments(index, debounced, period, now),
    [index, debounced, period, now],
  );
  const total = groups.upcoming.length + groups.past.length;
  const settling =
    normalizeAppointmentSearch(text) !== normalizeAppointmentSearch(debounced);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text), 200);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => {
    const touch = window.matchMedia(
      '(max-width: 767px), (pointer: coarse)',
    ).matches;
    root.current
      ?.querySelector<HTMLElement>(touch ? 'h2' : 'input')
      ?.focus({ preventScroll: true });
  }, []);
  const render = (events: CalendarEvent[], title: string) =>
    events.length > 0 && (
      <section className="appointment-search-group" aria-label={title}>
        <h3>{title}</h3>
        <ul className="event-list">
          {events.map((event) => (
            <CalendarEventRow
              key={event.id}
              event={event}
              zone={zone}
              showDate
              compact
              onEdit={onEdit}
              onFeedback={onFeedback}
              onShowInPlanner={() => onShowInPlanner(event)}
            />
          ))}
        </ul>
      </section>
    );
  return (
    <section
      ref={root}
      className="appointment-search"
      aria-labelledby="appointment-search-heading"
    >
      <header className="appointment-search-header">
        <h2 id="appointment-search-heading" tabIndex={-1}>
          {t.title}
        </h2>
        <Button variant="ghost" icon={ArrowLeft} onClick={onClose}>
          {t.back}
        </Button>
      </header>
      <form
        role="search"
        aria-label={t.title}
        onSubmit={(event) => event.preventDefault()}
      >
        <CollectionSearch
          label={t.title}
          value={text}
          onChange={(value) => {
            setText(value);
            setLimit(50);
          }}
        />
        <div className="view-controls" role="group" aria-label={t.period}>
          {(['all', 'upcoming', 'past'] as const).map((value) => (
            <Button
              key={value}
              variant="ghost"
              aria-pressed={period === value}
              onClick={() => {
                setPeriod(value);
                setLimit(50);
              }}
            >
              {t[value]}
            </Button>
          ))}
        </div>
      </form>
      <p className="section-help">{t.hint}</p>
      {!active ? (
        <p className="compact-empty" role="status">
          {t.empty}
        </p>
      ) : result.status === 'error' ? (
        <div role="alert">
          <p>{t.error}</p>
          <Button onClick={result.retry}>{t.retry}</Button>
        </div>
      ) : result.status === 'loading' || settling ? (
        <p role="status">{t.loading}</p>
      ) : (
        <>
          <p role="status" className="field-help">
            {t.count(total)}
          </p>
          {total === 0 ? (
            <p className="compact-empty">{t.none}</p>
          ) : (
            <>
              {render(groups.upcoming.slice(0, limit), t.nextGroup)}
              {render(
                groups.past.slice(
                  0,
                  Math.max(0, limit - groups.upcoming.length),
                ),
                t.pastGroup,
              )}
              {total > limit && (
                <Button onClick={() => setLimit((value) => value + 50)}>
                  {t.more}
                </Button>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
