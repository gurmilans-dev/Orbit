import { AppointmentTitle } from './AppointmentRoute';
import { appointmentMessages } from './appointment-messages';
import { useState } from 'react';
import { MoreHorizontal, Pencil, Trash2, Video, Clock3 } from 'lucide-react';
import type { CalendarEvent } from '../../types/domain';
import { useDatabase } from '../../app/providers/storage-context';
import { deleteCalendarEvent } from '../../db/repositories/calendar-events';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { eventTimeLabel } from '../../lib/event-time';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { calendarMessages } from './calendar-messages';

export function CalendarEventRow({
  event,
  zone,
  onEdit,
  onFeedback,
}: {
  event: CalendarEvent;
  zone: string;
  onEdit: (event: CalendarEvent) => void;
  onFeedback: (message: string) => void;
}) {
  const db = useDatabase();
  const [deleting, setDeleting] = useState(false);
  const t = useMessages(calendarMessages);
  const common = useMessages(commonMessages);
  const extras = useMessages(appointmentMessages);
  return (
    <li className="event-row" data-event-id={event.id}>
      <div className="task-copy">
        <p className="event-time">
          <Clock3 size={14} aria-hidden="true" />{' '}
          {eventTimeLabel(event.startsAt, event.endsAt, zone)}
        </p>
        <AppointmentTitle event={event} />
        {event.meetingUrl && (
          <a
            className="event-join"
            href={event.meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Video size={16} aria-hidden="true" />
            {extras.join}
          </a>
        )}
        {event.description && (
          <p className="task-description">{event.description}</p>
        )}
        {event.timeZone !== zone && (
          <p className="field-help">{t.originallyIn(event.timeZone)}</p>
        )}
      </div>
      <details
        className="row-actions"
        onKeyDown={(key) => {
          if (key.key === 'Escape') {
            key.currentTarget.open = false;
            key.currentTarget.querySelector('summary')?.focus();
          }
        }}
      >
        <summary aria-label={t.actionsFor(event.title)}>
          <MoreHorizontal size={20} aria-hidden="true" />
        </summary>
        <div className="action-popover">
          {(['edit', 'delete'] as const).map((label) => (
            <Button
              key={label}
              variant="ghost"
              icon={label === 'edit' ? Pencil : Trash2}
              className={label === 'delete' ? 'error-text' : ''}
              onClick={(click) => {
                const details = click.currentTarget.closest('details');
                details?.removeAttribute('open');
                details?.querySelector('summary')?.focus();
                if (label === 'edit') onEdit(event);
                else setDeleting(true);
              }}
            >
              {common[label]}
            </Button>
          ))}
        </div>
      </details>
      {deleting && (
        <ConfirmDialog
          title={t.deleteTitle}
          description={t.deleteDescription(event.title)}
          confirmLabel={t.deleteConfirm}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteCalendarEvent(db, event.id);
            onFeedback(t.deleted);
          }}
        />
      )}
    </li>
  );
}
