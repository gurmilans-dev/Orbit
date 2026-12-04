import { MapPin } from 'lucide-react';
import { appointmentMessages } from './appointment-messages';
import { AppointmentExtrasFields } from './AppointmentExtrasFields';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import type { CalendarEvent } from '../../types/domain';
import { calendarEventDraftSchema } from '../../types/domain';
import { useDatabase } from '../../app/providers/storage-context';
import {
  createCalendarEvent,
  updateCalendarEvent,
} from '../../db/repositories/calendar-events';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import { localTimeChoices, viewingTimeZone } from '../../lib/event-time';
import {
  eventFormDuration,
  eventFormValues,
  moveEventStart,
  parseEventForm,
} from './event-form';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { calendarMessages } from './calendar-messages';

export function EventEditor({
  date,
  zone: openingZone,
  initial,
  onClose,
  onSaved,
}: {
  date: string;
  zone: string;
  initial?: CalendarEvent;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const db = useDatabase();
  const [zone] = useState(openingZone);
  const [seed] = useState(() => eventFormValues(date, zone, initial));
  const [values, setValues] = useState(seed);
  const duration = useRef(
    initial
      ? Date.parse(initial.endsAt) - Date.parse(initial.startsAt)
      : 60 * 60_000,
  );
  const [showEndDate, setShowEndDate] = useState(
    seed.startDate !== seed.endDate,
  );
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const id = useId();
  const appointment = useMessages(appointmentMessages);
  const t = useMessages(calendarMessages);
  const common = useMessages(commonMessages);
  const changeEnd = (
    patch: Partial<Pick<typeof values, 'endDate' | 'endTime' | 'endChoice'>>,
  ) => {
    const next = { ...values, ...patch, endChoice: patch.endChoice ?? '' };
    const nextDuration = eventFormDuration(next, zone);
    if (nextDuration) duration.current = nextDuration;
    setValues(next);
  };
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const close = () => {
    if (JSON.stringify(values) !== JSON.stringify(seed)) setDiscard(true);
    else onClose();
  };
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    if (
      await action.run(async () => {
        const draft = parseEventForm(
          values,
          seed,
          zone,
          viewingTimeZone(),
          initial,
        );
        if (initial) await updateCalendarEvent(db, initial.id, draft);
        else
          await createCalendarEvent(db, calendarEventDraftSchema.parse(draft));
      })
    ) {
      onSaved(initial ? t.updated : t.added);
      onClose();
    }
  }
  return (
    <Dialog
      title={initial ? t.edit : t.add}
      onClose={close}
      busy={action.pending}
    >
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        aria-busy={action.pending}
        aria-describedby={action.error ? `${id}-error` : undefined}
        noValidate
      >
        {initial && initial.timeZone !== zone && (
          <p className="field-help">{t.originallyIn(initial.timeZone)}.</p>
        )}
        <fieldset disabled={action.pending}>
          <label className="form-field">
            {common.title}
            <input
              data-autofocus
              maxLength={200}
              value={values.title}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
              aria-invalid={Boolean(action.error) && !values.title.trim()}
              aria-describedby={
                action.error && !values.title.trim() ? `${id}-error` : undefined
              }
            />
          </label>
          <label className="form-field">
            {t.date}
            <input
              type="date"
              min="0001-01-01"
              max="9999-12-31"
              required
              aria-label={t.startDate}
              value={values.startDate}
              onChange={(event) =>
                setValues(
                  moveEventStart(
                    values,
                    { startDate: event.target.value },
                    zone,
                    duration.current,
                  ),
                )
              }
            />
          </label>
          <div className="event-time-range">
            {(['start', 'end'] as const).map((part) => {
              const choices = localTimeChoices(
                values[`${part}Date`],
                values[`${part}Time`],
                zone,
              );
              return (
                <div key={part} className="event-time-fields">
                  <label className="form-field">
                    {t[`${part}Time`]}
                    <input
                      type="time"
                      required
                      value={values[`${part}Time`]}
                      onChange={(event) =>
                        part === 'start'
                          ? setValues(
                              moveEventStart(
                                values,
                                { startTime: event.target.value },
                                zone,
                                duration.current,
                              ),
                            )
                          : changeEnd({ endTime: event.target.value })
                      }
                    />
                  </label>
                  {choices.length === 2 && (
                    <label className="form-field">
                      {t[`${part}Occurrence`]}
                      <select
                        value={values[`${part}Choice`]}
                        onChange={(event) =>
                          part === 'start'
                            ? setValues(
                                moveEventStart(
                                  values,
                                  { startChoice: event.target.value },
                                  zone,
                                  duration.current,
                                ),
                              )
                            : changeEnd({ endChoice: event.target.value })
                        }
                      >
                        <option value="">{t.chooseOccurrence}</option>
                        {choices.map((choice, index) => (
                          <option key={choice.instant} value={choice.instant}>
                            {t.occurrence(index === 0, choice.offset)}
                          </option>
                        ))}
                      </select>
                      <span className="field-help">{t.clocksBack}</span>
                    </label>
                  )}
                </div>
              );
            })}
          </div>
          <label className="event-other-day">
            <input
              type="checkbox"
              checked={showEndDate || values.endDate !== values.startDate}
              onChange={(event) => {
                setShowEndDate(event.target.checked);
                if (!event.target.checked)
                  changeEnd({ endDate: values.startDate });
              }}
            />
            <span>{t.differentEndDate}</span>
          </label>
          {(showEndDate || values.endDate !== values.startDate) && (
            <label className="form-field">
              {t.endDate}
              <input
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                required
                value={values.endDate}
                onChange={(event) => changeEnd({ endDate: event.target.value })}
              />
            </label>
          )}
          <p className="field-help event-time-help">
            {t.timesIn(zone)} {t.durationHelp}
          </p>
          <label className="form-field">
            <span className="appointment-location-label">
              <MapPin size={16} aria-hidden="true" /> {appointment.location}
            </span>
            <input
              type="text"
              dir="auto"
              value={values.location}
              onChange={(event) =>
                setValues({ ...values, location: event.target.value })
              }
            />
          </label>
          <label className="form-field">
            {common.description}
            <textarea
              maxLength={10000}
              rows={2}
              value={values.description}
              onChange={(event) =>
                setValues({ ...values, description: event.target.value })
              }
            />
          </label>
          <AppointmentExtrasFields values={values} onChange={setValues} />
        </fieldset>
        {action.error && (
          <p
            ref={error}
            tabIndex={-1}
            role="alert"
            className="form-error"
            id={`${id}-error`}
          >
            {action.error}
          </p>
        )}
        {discard && (
          <div className="discard-notice">
            <p>{common.discardPrompt}</p>
            <div className="inline-actions">
              <Button
                disabled={action.pending}
                onClick={() => setDiscard(false)}
              >
                {common.keepEditing}
              </Button>
              <Button
                className="button-danger"
                disabled={action.pending}
                onClick={onClose}
              >
                {common.discardChanges}
              </Button>
            </div>
          </div>
        )}
        <div className="dialog-actions">
          <Button disabled={action.pending} onClick={close}>
            {common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={action.pending}>
            {action.pending
              ? common.saving
              : initial
                ? common.saveChanges
                : t.add}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
