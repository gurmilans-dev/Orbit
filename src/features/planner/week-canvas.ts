import { Temporal } from '@js-temporal/polyfill';
import type { CalendarEvent } from '../../types/domain';
import { dayInterval } from '../../lib/event-time';

export interface CanvasEvent {
  event: CalendarEvent;
  top: number;
  height: number;
  lane: number;
  lanes: number;
}

/** Project real instants into one local day, including DST and clipped multi-day events. */
export function weekColumn(
  events: CalendarEvent[],
  date: string,
  zone: string,
): { events: CanvasEvent[]; hours: Array<{ label: string; top: number }> } {
  const interval = dayInterval(date, zone);
  const start = Date.parse(interval.start);
  const end = Date.parse(interval.end);
  const span = end - start;
  if (span <= 0) return { events: [], hours: [] };
  const position = (instant: number) => ((instant - start) / span) * 100;
  const clipped = events
    .map((event) => ({
      event,
      start: Math.max(start, Date.parse(event.startsAt)),
      end: Math.min(end, Date.parse(event.endsAt)),
    }))
    .filter((event) => event.end > event.start)
    .sort(
      (a, b) =>
        a.start - b.start ||
        a.end - b.end ||
        a.event.id.localeCompare(b.event.id),
    );
  const projected: CanvasEvent[] = [];
  let cluster: CanvasEvent[] = [];
  let laneEnds: number[] = [];
  const finishCluster = () => {
    for (const item of cluster) item.lanes = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };
  for (const item of clipped) {
    if (laneEnds.length && laneEnds.every((value) => value <= item.start))
      finishCluster();
    let lane = laneEnds.findIndex((value) => value <= item.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = item.end;
    const card = {
      event: item.event,
      top: position(item.start),
      height: position(item.end) - position(item.start),
      lane,
      lanes: 1,
    };
    cluster.push(card);
    projected.push(card);
  }
  finishCluster();
  const hours = Array.from({ length: 12 }, (_, index) => index * 2).flatMap(
    (hour) => {
      const instant = Temporal.PlainDate.from(date).toZonedDateTime({
        timeZone: zone,
        plainTime: Temporal.PlainTime.from({ hour }),
      });
      // Compatible disambiguation advances nonexistent clock hours. Do not label
      // that later instant as the requested hour on a spring-forward day.
      if (instant.hour !== hour || instant.toPlainDate().toString() !== date)
        return [];
      return [
        {
          label: `${String(hour).padStart(2, '0')}:00`,
          top: position(instant.epochMilliseconds),
        },
      ];
    },
  );
  return { events: projected, hours };
}
