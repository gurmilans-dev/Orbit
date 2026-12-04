import ICAL from 'ical.js';
import { Temporal } from '@js-temporal/polyfill';
import {
  appointmentUrlSchema,
  normalizeLocation,
  isMapDestination,
  locationSchema,
  eventContactSchema,
  type EventContact,
} from '../../../../shared/appointments';
import { isIanaTimeZone } from '../../../../shared/calendar';
import {
  calendarEventDraftSchema,
  type CalendarEventDraft,
} from '../../../types/domain';

export const maxIcsBytes = 1024 * 1024;
export const maxIcsEvents = 500;
export type IcsIssue =
  | 'invalid'
  | 'tooLarge'
  | 'tooMany'
  | 'empty'
  | 'recurring'
  | 'allDay'
  | 'cancelled'
  | 'method'
  | 'timeZone'
  | 'time'
  | 'missingEnd'
  | 'repeatedUid';
export type IcsWarning =
  'floating' | 'convertedZone' | 'ambiguous' | 'extras' | 'locationInNotes';
export class IcsImportError extends Error {
  constructor(readonly code: IcsIssue) {
    super(code);
  }
}
export type IcsItem = {
  key: number;
  title: string;
  warnings: IcsWarning[];
} & (
  | { status: 'ready'; id: string; draft: CalendarEventDraft }
  | { status: 'unsupported'; reason: IcsIssue }
);

type Component = InstanceType<typeof ICAL.Component>;
type Property = InstanceType<typeof ICAL.Property>;
function value(component: Component, name: string): string {
  const result: unknown = component.getFirstPropertyValue(name);
  return typeof result === 'string' ? result.trim() : '';
}
function rawValue(property: Property): string {
  const json: unknown = property.toJSON();
  if (!Array.isArray(json) || typeof json[3] !== 'string')
    throw new IcsImportError('time');
  return json[3];
}

/** Bound work before invoking the standards parser, including folded component lines. */
function inspectEnvelope(text: string): string {
  if (new TextEncoder().encode(text).length > maxIcsBytes)
    throw new IcsImportError('tooLarge');
  const source = text.replace(/^\uFEFF/, '').trim();
  const lines = source.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  if (lines.length > 40_000 || source.includes('\0'))
    throw new IcsImportError('invalid');
  const stack: string[] = [];
  let roots = 0;
  let events = 0;
  for (const line of lines) {
    if (line.length > 64_000) throw new IcsImportError('tooLarge');
    const begin = /^BEGIN:([A-Z]+)$/i.exec(line);
    const end = /^END:([A-Z]+)$/i.exec(line);
    if (begin?.[1]) {
      const name = begin[1].toUpperCase();
      if (!stack.length) {
        roots++;
        if (name !== 'VCALENDAR') throw new IcsImportError('invalid');
      }
      if (name === 'VEVENT' && ++events > maxIcsEvents)
        throw new IcsImportError('tooMany');
      stack.push(name);
      if (stack.length > 8) throw new IcsImportError('invalid');
    } else if (end?.[1] && stack.pop() !== end[1].toUpperCase()) {
      throw new IcsImportError('invalid');
    }
  }
  if (stack.length || roots !== 1) throw new IcsImportError('invalid');
  return source;
}

/** UUIDv5 gives repeated imports/devices the same record identity. It grants no authority. */
async function importId(identity: string): Promise<string> {
  const namespace = '573a8c21ed0d49c0a253a3c3364eac37';
  const prefix = Uint8Array.from(namespace.match(/../g) ?? [], (part) =>
    Number.parseInt(part, 16),
  );
  const name = new TextEncoder().encode(identity);
  const input = new Uint8Array(prefix.length + name.length);
  input.set(prefix);
  input.set(name, prefix.length);
  const bytes = new Uint8Array(
    await crypto.subtle.digest('SHA-1', input),
  ).slice(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function instant(
  component: Component,
  name: string,
  fallbackZone: string,
  warnings: Set<IcsWarning>,
): { instant: string; zone: string } {
  const property = component.getFirstProperty(name);
  if (!property) throw new IcsImportError('time');
  if (property.type === 'date') throw new IcsImportError('allDay');
  const raw = rawValue(property);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z?$/.test(raw))
    throw new IcsImportError('time');
  const zone = property.getFirstParameter('tzid');
  if (raw.endsWith('Z')) {
    if (zone) throw new IcsImportError('timeZone');
    return {
      instant: Temporal.Instant.from(raw).toString({
        smallestUnit: 'millisecond',
      }),
      zone: 'UTC',
    };
  }
  const plain = Temporal.PlainDateTime.from(raw, { overflow: 'reject' });
  if (plain.year < 1 || plain.year > 9999) throw new IcsImportError('time');
  if (zone && !isIanaTimeZone(zone)) {
    // Definitions belong to this file; never register them globally or fetch timezone URLs.
    const time: unknown = property.getFirstValue();
    if (
      !(time instanceof ICAL.Time) ||
      time.zone.tzid !== zone ||
      !component.getTimeZoneByID(zone)
    )
      throw new IcsImportError('timeZone');
    warnings.add('convertedZone');
    const date = time.toJSDate();
    const roundtrip = ICAL.Time.fromJSDate(date, true).convertToZone(time.zone);
    if (
      roundtrip.toString().slice(0, 19) !==
      plain.toString({ smallestUnit: 'second' })
    )
      throw new IcsImportError('time');
    return { instant: date.toISOString(), zone: fallbackZone };
  }
  const resolvedZone = zone || fallbackZone;
  if (!zone) warnings.add('floating');
  const earlier = plain.toZonedDateTime(resolvedZone, {
    disambiguation: 'earlier',
  });
  const later = plain.toZonedDateTime(resolvedZone, {
    disambiguation: 'later',
  });
  // Reject nonexistent wall times; RFC 5545 selects the first occurrence of a repeated time.
  if (!earlier.toPlainDateTime().equals(plain))
    throw new IcsImportError('time');
  if (earlier.epochNanoseconds !== later.epochNanoseconds)
    warnings.add('ambiguous');
  return {
    instant: earlier.toInstant().toString({ smallestUnit: 'millisecond' }),
    zone: resolvedZone,
  };
}

function extras(
  component: Component,
  warnings: Set<IcsWarning>,
  locationLabel: string,
) {
  const description = value(component, 'description');
  const places = component
    .getAllProperties('location')
    .map((property) => {
      const text: unknown = property.getFirstValue();
      if (text == null) return '';
      if (typeof text !== 'string') throw new IcsImportError('invalid');
      return text;
    })
    .filter((text) => text.trim());
  const location = places.join('\n');
  const urls = new Set<string>();
  // Treat markup as inert notes, not as resources to import (for example tracking images).
  const textForLinks = `${description}\n${location}`.replace(/<[^<>]*>/g, ' ');
  for (const candidate of [
    value(component, 'x-microsoft-skypeteamsmeetingurl'),
    value(component, 'x-google-conference'),
    value(component, 'url'),
    ...(textForLinks.match(/https?:\/\/[^\s<>"]+/gi) ?? []).map((url) =>
      url.replace(/[.,;)\]]+$/, ''),
    ),
  ]) {
    if (!candidate) continue;
    const checked = appointmentUrlSchema.safeParse(candidate);
    if (checked.success) urls.add(checked.data);
    else warnings.add('extras');
  }
  const meetingUrl = [...urls].find((url) => {
    const host = new URL(url).hostname.toLowerCase();
    return [
      'meet.google.com',
      'teams.microsoft.com',
      'teams.live.com',
      'teams.cloud.microsoft',
      'zoom.us',
    ].some((known) => host === known || host.endsWith(`.${known}`));
  });
  const parsedLocation = locationSchema.safeParse(normalizeLocation(location));
  const physical =
    places.length === 1 &&
    parsedLocation.success &&
    isMapDestination(parsedLocation.data)
      ? parsedLocation.data
      : undefined;
  const keepInNotes = location && !physical && location.trim() !== meetingUrl;
  if (keepInNotes) warnings.add('locationInNotes');
  const notes = [
    description,
    keepInNotes ? locationLabel + ': ' + location : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  const resources = [...urls].filter((url) => url !== meetingUrl);
  if (resources.length > 10) warnings.add('extras');
  const contacts = new Map<string, EventContact>();
  for (const property of [
    ...component.getAllProperties('organizer'),
    ...component.getAllProperties('attendee'),
  ]) {
    const address: unknown = property.getFirstValue();
    if (typeof address !== 'string' || !/^mailto:/i.test(address)) {
      warnings.add('extras');
      continue;
    }
    const checked = eventContactSchema.safeParse({
      id: crypto.randomUUID(),
      name: property.getFirstParameter('cn') || undefined,
      email: address.slice(7),
    });
    if (!checked.success) warnings.add('extras');
    else contacts.set(checked.data.email.toLowerCase(), checked.data);
  }
  if (contacts.size > 10) warnings.add('extras');
  return {
    location: physical,
    description: notes || undefined,
    meetingUrl,
    links: resources.slice(0, 10).map((url) => ({
      id: crypto.randomUUID(),
      label: new URL(url).hostname,
      url,
    })),
    contacts: [...contacts.values()].slice(0, 10),
    reminders: [],
  };
}

export async function parseIcs(
  text: string,
  viewingZone: string,
  locationLabel = 'Location',
): Promise<IcsItem[]> {
  if (!isIanaTimeZone(viewingZone)) throw new IcsImportError('timeZone');
  let calendar: Component;
  try {
    calendar = ICAL.Component.fromString(inspectEnvelope(text));
  } catch (error) {
    throw error instanceof IcsImportError
      ? error
      : new IcsImportError('invalid');
  }
  if (calendar.name !== 'vcalendar' || value(calendar, 'version') !== '2.0')
    throw new IcsImportError('invalid');
  const components = calendar.getAllSubcomponents('vevent');
  if (!components.length) throw new IcsImportError('empty');
  const method = value(calendar, 'method').toUpperCase();
  const calendarZone = value(calendar, 'x-wr-timezone');
  const fallbackZone = isIanaTimeZone(calendarZone)
    ? calendarZone
    : viewingZone;
  const counts = new Map<string, number>();
  const recurring = new Set<string>();
  for (const component of components) {
    const uid = value(component, 'uid');
    if (uid) counts.set(uid, (counts.get(uid) ?? 0) + 1);
    if (
      ['rrule', 'rdate', 'exdate', 'recurrence-id'].some((name) =>
        component.hasProperty(name),
      )
    )
      recurring.add(uid);
  }
  return Promise.all(
    components.map(async (component, key): Promise<IcsItem> => {
      const title = value(component, 'summary');
      const uid = value(component, 'uid');
      const warnings = new Set<IcsWarning>();
      try {
        if (
          method === 'CANCEL' ||
          value(component, 'status').toUpperCase() === 'CANCELLED'
        )
          throw new IcsImportError('cancelled');
        if (method && !['PUBLISH', 'REQUEST'].includes(method))
          throw new IcsImportError('method');
        if (recurring.has(uid)) throw new IcsImportError('recurring');
        if ((counts.get(uid) ?? 0) > 1) throw new IcsImportError('repeatedUid');
        if (uid.length > 2048) throw new IcsImportError('invalid');
        if (
          component.getAllProperties('dtstart').length !== 1 ||
          component.getAllProperties('dtend').length > 1
        )
          throw new IcsImportError('time');
        const start = instant(component, 'dtstart', fallbackZone, warnings);
        let end: string;
        if (component.hasProperty('dtend')) {
          if (component.hasProperty('duration'))
            throw new IcsImportError('time');
          end = instant(component, 'dtend', fallbackZone, warnings).instant;
        } else {
          const duration: unknown = component.getFirstPropertyValue('duration');
          if (!(duration instanceof ICAL.Duration) || duration.toSeconds() <= 0)
            throw new IcsImportError('missingEnd');
          if (
            warnings.has('convertedZone') &&
            (duration.weeks || duration.days)
          )
            throw new IcsImportError('timeZone');
          // Nominal days follow the event's civil calendar, including DST changes.
          end = Temporal.Instant.from(start.instant)
            .toZonedDateTimeISO(start.zone)
            .add({
              weeks: duration.weeks,
              days: duration.days,
              hours: duration.hours,
              minutes: duration.minutes,
              seconds: duration.seconds,
            })
            .toInstant()
            .toString({ smallestUnit: 'millisecond' });
        }
        const draft = calendarEventDraftSchema.parse({
          title,
          startsAt: start.instant,
          endsAt: end,
          timeZone: start.zone,
          ...extras(component, warnings, locationLabel),
        });
        const id = await importId(
          uid
            ? `uid:${uid}`
            : `event:${JSON.stringify([draft.title, draft.startsAt, draft.endsAt])}`,
        );
        return {
          key,
          title,
          status: 'ready',
          id,
          draft,
          warnings: [...warnings],
        };
      } catch (error) {
        return {
          key,
          title,
          status: 'unsupported',
          reason: error instanceof IcsImportError ? error.code : 'invalid',
          warnings: [...warnings],
        };
      }
    }),
  );
}
