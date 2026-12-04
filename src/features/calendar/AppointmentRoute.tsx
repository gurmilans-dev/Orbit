import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { calendarEventSchema, type CalendarEvent } from '../../types/domain';
import { useDatabase, useStorage } from '../../app/providers/storage-context';
import { deleteCalendarEvent } from '../../db/repositories/calendar-events';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useViewingTimeZone } from '../../lib/use-viewing-time-zone';
import {
  eventTimeLabel,
  formatEventDate,
  localEventFields,
} from '../../lib/event-time';
import { useMessages } from '../../i18n/language-context';
import { useAccount } from '../account/account-context';
import { contactMailto, isMapDestination } from '../../../shared/appointments';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { commonMessages } from '../../i18n/common';
import { calendarMessages } from './calendar-messages';
import { appointmentMessages } from './appointment-messages';
import { directionsUrl, readMapsProvider } from './map-directions';
import { EventEditor } from './EventEditor';
import { ReminderSyncState } from './ReminderSyncState';
import {
  Bell,
  Clock3,
  FileText,
  Mail,
  Copy,
  MapPin,
  Navigation,
  Pencil,
  Trash2,
  Users,
  Video,
} from 'lucide-react';

export function AppointmentRoute() {
  const { state } = useStorage();
  const [params, setParams] = useSearchParams();
  const id = params.get('event');
  if (!id || state.status !== 'ready') return null;
  return (
    <AppointmentDetail
      key={id}
      id={id}
      expectedAccount={params.get('account')}
      onClose={() => {
        const next = new URLSearchParams(params);
        next.delete('event');
        next.delete('account');
        setParams(next, { replace: true });
      }}
    />
  );
}
function AppointmentDetail({
  id,
  expectedAccount,
  onClose,
}: {
  id: string;
  expectedAccount: string | null;
  onClose: () => void;
}) {
  const db = useDatabase();
  const account = useAccount()?.account;
  const t = useMessages(appointmentMessages);
  const common = useMessages(commonMessages);
  const calendar = useMessages(calendarMessages);
  const zone = useViewingTimeZone();
  const [copyFeedback, setCopyFeedback] = useState<{
    address: string;
    message: 'copied' | 'copyFailed';
  }>();
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState<{
    event: CalendarEvent;
    zone: string;
  }>();
  const query = useDatabaseQuery(
    useCallback(async () => {
      if (expectedAccount && expectedAccount !== account?.id) return undefined;
      const record = await db.calendarEvents.get(id);
      return record ? calendarEventSchema.parse(record) : undefined;
    }, [db, id, account?.id, expectedAccount]),
  );
  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setCopyFeedback({ address, message: 'copied' });
    } catch {
      setCopyFeedback({ address, message: 'copyFailed' });
    }
  }
  if (editing)
    return (
      <EventEditor
        initial={editing.event}
        zone={editing.zone}
        date={localEventFields(editing.event.startsAt, editing.zone).date}
        onClose={() => setEditing(undefined)}
        onSaved={() => setEditing(undefined)}
      />
    );
  const event = query.status === 'ready' ? query.data : undefined;
  const location = event?.location;
  return (
    <>
      <Dialog title={t.details} onClose={onClose}>
        {query.status === 'loading' ? (
          <p role="status">{t.loading}</p>
        ) : query.status === 'error' ? (
          <>
            <p role="alert">{t.detailsError}</p>
            <Button onClick={query.retry}>{t.retry}</Button>
          </>
        ) : !event ? (
          <p role="status">{t.missing}</p>
        ) : (
          <div className="appointment-detail">
            <h3>{event.title}</h3>
            <p>{formatEventDate(event.startsAt, zone)}</p>
            <p className="appointment-time">
              <Clock3 size={16} aria-hidden="true" />
              {eventTimeLabel(event.startsAt, event.endsAt, zone)}
            </p>
            <p className="field-help">{zone}</p>
            {location && (
              <section className="appointment-location">
                <h4>
                  <MapPin size={16} aria-hidden="true" />
                  {t.location}
                </h4>
                <p dir="auto">{location}</p>
                <div className="inline-actions">
                  {isMapDestination(location) && (
                    <Button
                      icon={Navigation}
                      onClick={() =>
                        window.open(
                          directionsUrl(location, readMapsProvider()),
                          '_blank',
                          'noopener,noreferrer',
                        )
                      }
                    >
                      {t.directions}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    icon={Copy}
                    onClick={() => void copyAddress(location)}
                  >
                    {t.copyAddress}
                  </Button>
                </div>
                {copyFeedback?.address === location && (
                  <p role="status">{t[copyFeedback.message]}</p>
                )}
              </section>
            )}
            {event.description && (
              <p className="appointment-notes">{event.description}</p>
            )}
            {event.meetingUrl && (
              <a
                className="button button-primary"
                href={event.meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Video size={16} aria-hidden="true" />
                {t.join}
              </a>
            )}
            {!!event.links?.length && (
              <section>
                <h4>
                  <FileText size={16} aria-hidden="true" />
                  {t.links}
                </h4>
                <ul>
                  {event.links.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!!event.contacts?.length && (
              <section>
                <h4>
                  <Users size={16} aria-hidden="true" />
                  {t.contacts}
                </h4>
                <ul>
                  {event.contacts.map((contact) => (
                    <li key={contact.id}>
                      <span>
                        {contact.name ? `${contact.name} · ` : ''}
                        {contact.email}
                      </span>{' '}
                      <a href={contactMailto(contact.email, event.title)}>
                        <Mail size={16} aria-hidden="true" />
                        {t.write}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!!event.reminders?.length && (
              <section>
                <h4>
                  <Bell size={16} aria-hidden="true" />
                  {t.reminders}
                </h4>
                <ul>
                  {event.reminders.map((reminder) => (
                    <li key={reminder.id}>
                      {reminder.minutesBefore === 0
                        ? t.atStart
                        : reminder.minutesBefore % 1440 === 0
                          ? t.days(reminder.minutesBefore / 1440)
                          : reminder.minutesBefore % 60 === 0
                            ? t.hours(reminder.minutesBefore / 60)
                            : t.minutes(reminder.minutesBefore)}
                    </li>
                  ))}
                </ul>
                <ReminderSyncState eventId={event.id} />
              </section>
            )}
            <div className="dialog-actions">
              <Button
                icon={Trash2}
                className="button-danger"
                onClick={() => setDeleting(true)}
              >
                {common.delete}
              </Button>
              <Button onClick={onClose}>{t.close}</Button>
              <Button
                variant="primary"
                icon={Pencil}
                onClick={() => setEditing({ event, zone })}
              >
                {t.edit}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
      {deleting && event && (
        <ConfirmDialog
          title={calendar.deleteTitle}
          description={calendar.deleteDescription(event.title)}
          confirmLabel={calendar.deleteConfirm}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteCalendarEvent(db, event.id);
            onClose();
          }}
        />
      )}
    </>
  );
}
export function AppointmentTitle({ event }: { event: CalendarEvent }) {
  return (
    <Link
      className="appointment-title"
      to={`?event=${encodeURIComponent(event.id)}`}
    >
      {event.title}
    </Link>
  );
}
