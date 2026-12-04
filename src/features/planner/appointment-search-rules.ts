import type { CalendarEvent } from '../../types/domain';

export type AppointmentSearchPeriod = 'all' | 'upcoming' | 'past';
export interface IndexedAppointment {
  event: CalendarEvent;
  text: string;
  start: number;
  end: number;
}
export function normalizeAppointmentSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
export function indexAppointments(
  events: CalendarEvent[],
): IndexedAppointment[] {
  return events.map((event) => ({
    event,
    text: normalizeAppointmentSearch(
      `${event.title} ${event.description ?? ''} ${event.location ?? ''}`,
    ),
    start: Date.parse(event.startsAt),
    end: Date.parse(event.endsAt),
  }));
}
export function searchAppointments(
  index: IndexedAppointment[],
  query: string,
  period: AppointmentSearchPeriod,
  now: number,
) {
  const text = normalizeAppointmentSearch(query);
  const upcoming: IndexedAppointment[] = [];
  const past: IndexedAppointment[] = [];
  if (text) {
    const terms = text.split(' ');
    for (const item of index) {
      if (!terms.every((term) => item.text.includes(term))) continue;
      if (item.end > now && period !== 'past') upcoming.push(item);
      else if (item.end <= now && period !== 'upcoming') past.push(item);
    }
  }
  upcoming.sort(
    (a, b) => a.start - b.start || a.event.id.localeCompare(b.event.id),
  );
  past.sort((a, b) => b.end - a.end || a.event.id.localeCompare(b.event.id));
  return {
    upcoming: upcoming.map((item) => item.event),
    past: past.map((item) => item.event),
  };
}
