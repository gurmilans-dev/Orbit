import { useEffect, useRef } from 'react';
import { CalendarDays, Check } from 'lucide-react';
import type { CalendarEvent, Task } from '../../types/domain';
import { formatCalendarDate } from '../../lib/dates';
import { eventTimeLabel } from '../../lib/event-time';
import { canvasMessages } from './canvas-messages';
import { useMessages } from '../../i18n/language-context';
import { weekColumn } from './week-canvas';

export function WeekCanvas({
  days,
  selectedDay,
  today,
  zone,
  events,
  tasks,
  onSelect,
  onEdit,
}: {
  days: string[];
  selectedDay: string;
  today: string;
  zone: string;
  events: CalendarEvent[];
  tasks: Task[];
  onSelect: (day: string) => void;
  onEdit: (event: CalendarEvent) => void;
}) {
  const t = useMessages(canvasMessages);
  const scroll = useRef<HTMLDivElement>(null);
  const week = days[0];
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 256;
  }, [week]);
  return (
    <section className="week-canvas" aria-label={t.schedule}>
      <div className="canvas-headings">
        <span className="canvas-corner">
          <CalendarDays size={17} aria-hidden="true" />
        </span>
        {days.map((day) => (
          <button
            type="button"
            key={day}
            className={`canvas-day ${day === today ? 'is-today' : ''}`}
            aria-pressed={day === selectedDay}
            aria-current={day === today ? 'date' : undefined}
            aria-label={formatCalendarDate(day, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            onClick={() => onSelect(day)}
          >
            <span>{formatCalendarDate(day, { weekday: 'short' })}</span>
            <strong>{formatCalendarDate(day, { day: 'numeric' })}</strong>
          </button>
        ))}
      </div>
      <div className="canvas-task-strip">
        <span className="canvas-strip-label">{t.tasks}</span>
        {days.map((day) => (
          <div key={day}>
            {tasks
              .filter(
                (task) =>
                  task.scheduledDate === day && task.status !== 'cancelled',
              )
              .slice(0, 2)
              .map((task) => (
                <button
                  type="button"
                  className={`canvas-task ${task.status === 'completed' ? 'is-completed' : ''}`}
                  key={task.id}
                  onClick={() => onSelect(day)}
                >
                  {task.status === 'completed' && (
                    <Check size={12} aria-hidden="true" />
                  )}
                  <span>{task.title}</span>
                </button>
              ))}
            {tasks.filter(
              (task) =>
                task.scheduledDate === day && task.status !== 'cancelled',
            ).length > 2 && (
              <button
                type="button"
                className="canvas-more"
                aria-label={`${t.open}: ${formatCalendarDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                onClick={() => onSelect(day)}
              >
                +
                {tasks.filter(
                  (task) =>
                    task.scheduledDate === day && task.status !== 'cancelled',
                ).length - 2}
              </button>
            )}
          </div>
        ))}
      </div>
      <div
        className="canvas-scroll"
        role="group"
        ref={scroll}
        tabIndex={0}
        aria-label={t.schedule}
      >
        <div className="canvas-time-grid">
          <div className="canvas-hours" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ top: `${(i / 12) * 100}%` }}>
                {String(i * 2).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {days.map((day) => {
            const model = weekColumn(events, day, zone);
            const shiftedHours = model.hours.some(
              (hour) =>
                Math.abs(
                  hour.top - (Number(hour.label.slice(0, 2)) / 24) * 100,
                ) > 0.01,
            );
            return (
              <div
                key={day}
                className={`canvas-column ${day === today ? 'is-today' : ''}`}
              >
                {model.hours.map((hour) => (
                  <span
                    key={hour.label}
                    className="canvas-hour-line"
                    style={{ top: `${hour.top}%` }}
                    aria-hidden="true"
                  >
                    {shiftedHours && (
                      <span className="canvas-local-hour">{hour.label}</span>
                    )}
                  </span>
                ))}
                {model.events.map((item) => (
                  <button
                    type="button"
                    key={item.event.id}
                    className="canvas-event"
                    aria-label={t.edit(
                      item.event.title,
                      eventTimeLabel(
                        item.event.startsAt,
                        item.event.endsAt,
                        zone,
                      ),
                    )}
                    style={{
                      top: `${item.top}%`,
                      height: `${item.height}%`,
                      left: `calc(${(item.lane / item.lanes) * 100}% + 3px)`,
                      width: `calc(${100 / item.lanes}% - 6px)`,
                    }}
                    onClick={(click) => {
                      click.currentTarget.focus({ preventScroll: true });
                      onEdit(item.event);
                    }}
                  >
                    <strong>{item.event.title}</strong>
                    <span>
                      {eventTimeLabel(
                        item.event.startsAt,
                        item.event.endsAt,
                        zone,
                      )}
                    </span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
