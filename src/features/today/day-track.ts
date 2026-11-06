import { Temporal } from '@js-temporal/polyfill';
import type { CalendarEvent } from '../../types/domain';
import { dayInterval, formatEventTime } from '../../lib/event-time';
import { pick } from '../../i18n/active';
import { todayMessages } from './today-messages';

export type TrackTiming = 'past' | 'current' | 'upcoming';

export interface TrackSegment {
  id: string;
  title: string;
  /** Percent offsets inside the visible window, already clamped to 0–100. */
  left: number;
  width: number;
  lane: 0 | 1;
  timing: TrackTiming;
}

export interface DayTrackModel {
  segments: TrackSegment[];
  hours: { label: string; left: number }[];
  /** Percent of the visible window already elapsed; undefined when “now” is outside it. */
  now: number | undefined;
  elapsed: number;
}

const DEFAULT_START_HOUR = 6;
const LABEL_HOURS = [0, 3, 6, 9, 12, 15, 18, 21];

function instantAt(date: string, zone: string, hour: number): number {
  return Temporal.PlainDate.from(date)
    .toZonedDateTime({
      timeZone: zone,
      plainTime: Temporal.PlainTime.from({ hour }),
    })
    .toInstant().epochMilliseconds;
}

function timing(start: number, end: number, now: number): TrackTiming {
  if (end <= now) return 'past';
  if (start <= now) return 'current';
  return 'upcoming';
}

/**
 * Projects a local day's events onto a horizontal track. The window starts at
 * 06:00 local time unless an event begins earlier, and always ends at the next
 * local midnight, so 23/25-hour days keep their real proportions.
 */
export function buildDayTrack(
  events: CalendarEvent[],
  date: string,
  zone: string,
  nowMs: number,
): DayTrackModel {
  const interval = dayInterval(date, zone);
  const dayStart = Date.parse(interval.start);
  const dayEnd = Date.parse(interval.end);
  const sixAm = instantAt(date, zone, DEFAULT_START_HOUR);
  const earliest = events.reduce(
    (min, event) => Math.min(min, Date.parse(event.startsAt)),
    Number.POSITIVE_INFINITY,
  );
  const windowStart = earliest < sixAm ? dayStart : sixAm;
  const span = dayEnd - windowStart;
  const position = (ms: number) =>
    Math.min(100, Math.max(0, ((ms - windowStart) / span) * 100));

  const sorted = [...events].sort(
    (a, b) =>
      Date.parse(a.startsAt) - Date.parse(b.startsAt) ||
      Date.parse(a.endsAt) - Date.parse(b.endsAt),
  );
  const laneEnds: [number, number] = [
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  const segments = sorted.flatMap((event): TrackSegment[] => {
    const start = Math.max(Date.parse(event.startsAt), windowStart);
    const end = Math.min(Date.parse(event.endsAt), dayEnd);
    if (end <= windowStart || start >= dayEnd) return [];
    const lane: 0 | 1 = laneEnds[0] <= start ? 0 : 1;
    laneEnds[lane] = Math.max(laneEnds[lane], end);
    const left = position(start);
    return [
      {
        id: event.id,
        title: event.title,
        left,
        width: Math.max(position(end) - left, 0),
        lane,
        timing: timing(
          Date.parse(event.startsAt),
          Date.parse(event.endsAt),
          nowMs,
        ),
      },
    ];
  });

  const hours = LABEL_HOURS.flatMap((hour) => {
    const at = instantAt(date, zone, hour);
    if (at < windowStart || at >= dayEnd) return [];
    return [{ label: String(hour).padStart(2, '0'), left: position(at) }];
  });

  return {
    segments,
    hours,
    now: nowMs >= windowStart && nowMs < dayEnd ? position(nowMs) : undefined,
    elapsed: position(nowMs),
  };
}

function relativeMinutes(fromMs: number, toMs: number): string {
  const t = pick(todayMessages).track;
  const minutes = Math.max(1, Math.round((toMs - fromMs) / 60_000));
  if (minutes < 60) return t.inMinutes(minutes);
  return t.inHours(Math.floor(minutes / 60), minutes % 60);
}

export type NextUp =
  | { kind: 'current'; title: string; until: string }
  | { kind: 'next'; title: string; at: string; relative: string; soon: boolean }
  | { kind: 'none' };

/** Describes the appointment in progress, or the next one still ahead, for one local day. */
export function nextUp(
  events: CalendarEvent[],
  zone: string,
  nowMs: number,
): NextUp {
  const sorted = [...events].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  const current = sorted.find(
    (event) =>
      Date.parse(event.startsAt) <= nowMs && Date.parse(event.endsAt) > nowMs,
  );
  if (current)
    return {
      kind: 'current',
      title: current.title,
      until: formatEventTime(current.endsAt, zone),
    };
  const next = sorted.find((event) => Date.parse(event.startsAt) > nowMs);
  if (!next) return { kind: 'none' };
  const startMs = Date.parse(next.startsAt);
  return {
    kind: 'next',
    title: next.title,
    at: formatEventTime(next.startsAt, zone),
    relative: relativeMinutes(nowMs, startMs),
    soon: startMs - nowMs <= 60 * 60_000,
  };
}
