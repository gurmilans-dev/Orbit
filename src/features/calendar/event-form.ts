import { normalizeLocation } from '../../../shared/appointments';
import type {
  EventContact,
  EventLink,
  EventReminder,
} from '../../../shared/appointments';
import type { CalendarEvent } from '../../types/domain';
import { calendarEventDraftSchema } from '../../types/domain';
import { ActionError } from '../../lib/action-errors';
import { isCalendarDate } from '../../lib/dates';
import {
  localEventFields,
  localTimeChoices,
  resolveLocalTime,
} from '../../lib/event-time';

export interface EventFormValues {
  meetingUrl: string;
  links: EventLink[];
  contacts: EventContact[];
  reminders: EventReminder[];
  title: string;
  location: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  startChoice: string;
  endChoice: string;
}

/** Rescheduling preserves the chosen elapsed duration; ambiguous times still require a choice. */
export function moveEventStart(
  values: EventFormValues,
  patch: Partial<
    Pick<EventFormValues, 'startDate' | 'startTime' | 'startChoice'>
  >,
  zone: string,
  duration: number,
): EventFormValues {
  const next = { ...values, ...patch, startChoice: patch.startChoice ?? '' };
  if (patch.startDate && values.endDate === values.startDate)
    next.endDate = patch.startDate;
  try {
    const start = resolveLocalTime(
      next.startDate,
      next.startTime,
      zone,
      next.startChoice,
    );
    const end = new Date(Date.parse(start) + duration).toISOString();
    const fields = localEventFields(end, zone);
    if (!isCalendarDate(fields.date)) return next;
    const choices = localTimeChoices(fields.date, fields.time, zone);
    return {
      ...next,
      endDate: fields.date,
      endTime: fields.time,
      endChoice:
        choices.length === 2
          ? (choices.find(
              (choice) =>
                Math.abs(Date.parse(choice.instant) - Date.parse(end)) < 60_000,
            )?.instant ?? '')
          : '',
    };
  } catch {
    // Keep invalid/unfinished input so the existing submit validation can explain it.
    return next;
  }
}

export function eventFormDuration(
  values: EventFormValues,
  zone: string,
): number | undefined {
  try {
    const start = resolveLocalTime(
      values.startDate,
      values.startTime,
      zone,
      values.startChoice,
    );
    const end = resolveLocalTime(
      values.endDate,
      values.endTime,
      zone,
      values.endChoice,
    );
    const duration = Date.parse(end) - Date.parse(start);
    return duration > 0 ? duration : undefined;
  } catch {
    return undefined;
  }
}

export function eventFormValues(
  date: string,
  zone: string,
  initial?: CalendarEvent,
): EventFormValues {
  const start = initial
    ? localEventFields(initial.startsAt, zone)
    : { date, time: '09:00' };
  const end = initial
    ? localEventFields(initial.endsAt, zone)
    : { date, time: '10:00' };
  const choice = (fields: typeof start, instant?: string) => {
    const choices = localTimeChoices(fields.date, fields.time, zone);
    if (choices.length !== 2) return '';
    return (
      choices.find((item) =>
        instant
          ? Math.abs(Date.parse(item.instant) - Date.parse(instant)) < 60_000
          : false,
      )?.instant ?? ''
    );
  };
  return {
    title: initial?.title ?? '',
    meetingUrl: initial?.meetingUrl ?? '',
    links: initial?.links ?? [],
    contacts: initial?.contacts ?? [],
    reminders: initial?.reminders ?? [],
    location: initial?.location ?? '',
    description: initial?.description ?? '',
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
    startChoice: choice(start, initial?.startsAt),
    endChoice: choice(end, initial?.endsAt),
  };
}

/** An unchanged wall-time field preserves the original instant, including sub-minute precision. */
export function parseEventForm(
  values: EventFormValues,
  seed: EventFormValues,
  zone: string,
  currentZone: string,
  initial?: CalendarEvent,
) {
  const startChanged =
    !initial ||
    values.startDate !== seed.startDate ||
    values.startTime !== seed.startTime ||
    values.startChoice !== seed.startChoice;
  const endChanged =
    !initial ||
    values.endDate !== seed.endDate ||
    values.endTime !== seed.endTime ||
    values.endChoice !== seed.endChoice;
  if ((startChanged || endChanged) && zone !== currentZone)
    throw new ActionError(
      'Your timezone changed while this form was open. Close and reopen it before changing appointment times. Your input has been kept.',
    );
  const draft = calendarEventDraftSchema.parse({
    title: values.title,
    meetingUrl: values.meetingUrl.trim() || undefined,
    links: values.links,
    contacts: values.contacts,
    reminders: values.reminders,
    location: normalizeLocation(values.location) || undefined,
    description: values.description || undefined,
    startsAt: startChanged
      ? resolveLocalTime(
          values.startDate,
          values.startTime,
          zone,
          values.startChoice,
        )
      : initial?.startsAt,
    endsAt: endChanged
      ? resolveLocalTime(values.endDate, values.endTime, zone, values.endChoice)
      : initial?.endsAt,
    timeZone: startChanged || endChanged ? zone : initial?.timeZone,
  });
  if (!initial) return draft;
  return {
    ...(values.meetingUrl !== seed.meetingUrl
      ? { meetingUrl: draft.meetingUrl }
      : {}),
    ...(JSON.stringify(values.links) !== JSON.stringify(seed.links)
      ? { links: draft.links }
      : {}),
    ...(JSON.stringify(values.contacts) !== JSON.stringify(seed.contacts)
      ? { contacts: draft.contacts }
      : {}),
    ...(JSON.stringify(values.reminders) !== JSON.stringify(seed.reminders)
      ? { reminders: draft.reminders }
      : {}),
    ...(values.title !== seed.title ? { title: draft.title } : {}),
    ...(normalizeLocation(values.location) !== seed.location
      ? { location: draft.location }
      : {}),
    ...(values.description !== seed.description
      ? { description: draft.description }
      : {}),
    ...(startChanged ? { startsAt: draft.startsAt } : {}),
    ...(endChanged ? { endsAt: draft.endsAt } : {}),
    ...(startChanged || endChanged ? { timeZone: zone } : {}),
  };
}
