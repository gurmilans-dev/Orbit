import { Temporal } from '@js-temporal/polyfill';
import { isCalendarDate } from './dates';
import { ActionError } from './action-errors';
import { dateLocale } from '../i18n/active';

export function viewingTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function isIanaTimeZone(zone: string): boolean {
  if (!/^[A-Za-z][A-Za-z0-9_+./-]*$/.test(zone)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function isUtcInstant(value: string): boolean {
  const instant = new Date(value);
  return (
    Number.isFinite(instant.getTime()) &&
    instant.getUTCFullYear() >= 1 &&
    instant.getUTCFullYear() <= 9999 &&
    instant.toISOString() === value
  );
}

/** Return only instants that map back to the exact wall time, never a DST normalization. */
export function localTimeChoices(
  date: string,
  time: string,
  zone: string,
): Array<{ instant: string; offset: string }> {
  if (
    !isCalendarDate(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !isIanaTimeZone(zone)
  )
    return [];
  const plain = Temporal.PlainDateTime.from(`${date}T${time}`);
  const choices = new Map<string, string>();
  for (const disambiguation of ['earlier', 'later'] as const) {
    const zoned = plain.toZonedDateTime(zone, { disambiguation });
    if (zoned.toPlainDateTime().equals(plain))
      choices.set(
        zoned.toInstant().toString({ smallestUnit: 'millisecond' }),
        zoned.offset,
      );
  }
  return [...choices]
    .map(([instant, offset]) => ({ instant, offset }))
    .sort((a, b) => a.instant.localeCompare(b.instant));
}

export function resolveLocalTime(
  date: string,
  time: string,
  zone: string,
  choice: string,
): string {
  if (!isCalendarDate(date)) throw new ActionError('Choose a valid date.');
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw new ActionError('Enter a valid time.');
  const choices = localTimeChoices(date, time, zone);
  if (!choices.length)
    throw new ActionError(
      'This local time does not exist because the clocks move forward. Choose another time.',
    );
  if (choices.length === 1 && choices[0]) return choices[0].instant;
  const selected = choices.find((item) => item.instant === choice);
  if (!selected)
    throw new ActionError(
      'This time occurs twice. Choose the first or second occurrence.',
    );
  return selected.instant;
}

export function localEventFields(
  instant: string,
  zone: string,
): { date: string; time: string } {
  const zoned = Temporal.Instant.from(instant).toZonedDateTimeISO(zone);
  return {
    date: zoned.toPlainDate().toString(),
    time: `${String(zoned.hour).padStart(2, '0')}:${String(zoned.minute).padStart(2, '0')}`,
  };
}

/** Half-open local-day interval; midnight conversion also handles 23/25-hour and skipped days. */
export function dayInterval(
  date: string,
  zone: string,
): { start: string; end: string } {
  if (!isCalendarDate(date) || !isIanaTimeZone(zone))
    throw new RangeError('Invalid local day or timezone');
  const day = Temporal.PlainDate.from(date);
  return {
    start: day
      .toZonedDateTime(zone)
      .toInstant()
      .toString({ smallestUnit: 'millisecond' }),
    end: day
      .add({ days: 1 })
      .toZonedDateTime(zone)
      .toInstant()
      .toString({ smallestUnit: 'millisecond' }),
  };
}

export function formatEventTime(instant: string, zone: string): string {
  const date = new Date(instant);
  return new Intl.DateTimeFormat(dateLocale(), {
    timeZone: zone,
    hour: '2-digit',
    minute: '2-digit',
    ...(date.getUTCSeconds() ? { second: '2-digit' } : {}),
  }).format(date);
}

/** Instants may map beyond the civil editor's years 1–9999 at a timezone boundary. */
export function formatEventDate(instant: string, zone: string): string {
  const date = localEventFields(instant, zone).date;
  return new Intl.DateTimeFormat(dateLocale(), {
    timeZone: zone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    era: isCalendarDate(date) ? undefined : 'short',
  }).format(new Date(instant));
}

export function eventTimeLabel(
  startsAt: string,
  endsAt: string,
  zone: string,
): string {
  const start = localEventFields(startsAt, zone);
  const end = localEventFields(endsAt, zone);
  if (start.date === end.date) {
    const startOffset =
      Temporal.Instant.from(startsAt).toZonedDateTimeISO(zone).offset;
    const endOffset =
      Temporal.Instant.from(endsAt).toZonedDateTimeISO(zone).offset;
    const showOffsets =
      startOffset !== endOffset ||
      localTimeChoices(start.date, start.time, zone).length === 2 ||
      localTimeChoices(end.date, end.time, zone).length === 2;
    return `${formatEventTime(startsAt, zone)}${showOffsets ? ` (UTC${startOffset})` : ''}–${formatEventTime(endsAt, zone)}${showOffsets ? ` (UTC${endOffset})` : ''}`;
  }
  const format = (instant: string) =>
    new Intl.DateTimeFormat(dateLocale(), {
      timeZone: zone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(instant));
  return `${format(startsAt)} – ${format(endsAt)}`;
}
