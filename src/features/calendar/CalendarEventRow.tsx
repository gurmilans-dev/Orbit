import { AppointmentTitle } from './AppointmentRoute';
import { appointmentMessages } from './appointment-messages';
import { useState } from 'react';
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  Video,
  Clock3,
  CalendarDays,
} from 'lucide-react';
import type { CalendarEvent } from '../../types/domain';
import { useDatabase } from '../../app/providers/storage-context';
import { deleteCalendarEvent } from '../../db/repositories/calendar-events';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  eventTimeLabel,
  formatEventDate,
  localEventFields,
} from '../../lib/event-time';
import { isCalendarDate } from '../../lib/dates';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { calendarMessages } from './calendar-messages';

export function CalendarEventRow({
  event,
  zone,
  onEdit,
  onFeedback,
  showDate = false,
  compact = false,
  onShowInPlanner,
}: {
  event: CalendarEvent;
  zone: string;
  onEdit: (event: CalendarEvent) => void;
  onFeedback: (message: string) => void;
  showDate?: boolean;
  compact?: boolean;
  onShowInPlanner?: () => void;
}) {
  const db = useDatabase();
  const [deleting, setDeleting] = useState(false);
  const t = useMessages(calendarMessages);
  const common = useMessages(commonMessages);
  const extras = useMessages(appointmentMessages);
  const startDate =
    showDate || onShowInPlanner
      ? localEventFields(event.startsAt, zone).date
      : undefined;
  const description =
    compact && event.description && event.description.length > 160
      ? `${Array.from(event.description).slice(0, 160).join('')}…`
      : event.description;
  return (
    <li className="event-row" data-event-id={event.id}>
      <div className="task-copy">
        {startDate &&
          startDate === localEventFields(event.endsAt, zone).date && (
            <p className="field-help">
              {formatEventDate(event.startsAt, zone)}
            </p>
          )}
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
        {description && <p className="task-description">{description}</p>}
        {event.timeZone !== zone && (
          <p className="field-help">{t.originallyIn(event.timeZone)}</p>
        )}
        {onShowInPlanner && event.location && (
          <p className="appointment-notes" dir="auto">
            {event.location}
          </p>
        )}
        {onShowInPlanner && (
          <Button
            variant="ghost"
            icon={CalendarDays}
            onClick={onShowInPlanner}
            disabled={!!startDate && !isCalendarDate(startDate)}
            title={
              startDate && !isCalendarDate(startDate)
                ? t.outsideCalendar
                : undefined
            }
          >
            {t.showInPlanner}
          </Button>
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
