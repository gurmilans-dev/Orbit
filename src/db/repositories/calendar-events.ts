import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { ActionError } from '../../lib/action-errors';
import {
  calendarEventDraftSchema,
  calendarEventPatchSchema,
  calendarEventSchema,
  type CalendarEvent,
  type CalendarEventDraft,
  type CalendarEventPatch,
} from '../../types/domain';

export async function createCalendarEvent(
  database: OrbitDatabase,
  input: CalendarEventDraft,
): Promise<CalendarEvent> {
  const draft = calendarEventDraftSchema.parse(input);
  const now = new Date().toISOString();
  const event = calendarEventSchema.parse({
    ...draft,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.calendarEvents.add(event);
    return event;
  } catch (cause) {
    throw new PersistenceError(
      'The appointment could not be saved. Keep your draft and try again.',
      cause,
    );
  }
}

async function requireCalendarEvent(
  database: OrbitDatabase,
  id: string,
): Promise<CalendarEvent> {
  const stored = await database.calendarEvents.get(id);
  if (!stored)
    throw new ActionError(
      'This appointment no longer exists. Reload the list to continue.',
    );
  return calendarEventSchema.parse(stored);
}

export async function updateCalendarEvent(
  database: OrbitDatabase,
  id: string,
  input: CalendarEventPatch,
): Promise<void> {
  const patch = calendarEventPatchSchema.parse(input);
  try {
    await database.transaction('rw', database.calendarEvents, async () => {
      const current = await requireCalendarEvent(database, id);
      await database.calendarEvents.put(
        calendarEventSchema.parse({
          ...current,
          ...patch,
          updatedAt: new Date().toISOString(),
        }),
      );
    });
  } catch (cause) {
    throw new PersistenceError(
      'The appointment could not be updated. Its previous details are unchanged.',
      cause,
    );
  }
}

export async function deleteCalendarEvent(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.calendarEvents.delete(id);
  } catch (cause) {
    throw new PersistenceError(
      'The appointment could not be deleted. Please try again.',
      cause,
    );
  }
}

export async function readCalendarEvents(
  database: OrbitDatabase,
  start: string,
  end: string,
): Promise<CalendarEvent[]> {
  const from = Date.parse(start);
  const until = Date.parse(end);
  if (
    !Number.isFinite(from) ||
    !Number.isFinite(until) ||
    from > until ||
    new Date(from).toISOString() !== start ||
    new Date(until).toISOString() !== end
  )
    throw new ActionError('Choose a valid calendar interval.');
  if (from === until) return [];
  try {
    // endsAt index excludes records already finished; the second bound retains multi-day events.
    return (
      await database.calendarEvents.where('endsAt').above(start).toArray()
    )
      .map((event) => calendarEventSchema.parse(event))
      .filter((event) => Date.parse(event.startsAt) < until)
      .sort(
        (a, b) =>
          a.startsAt.localeCompare(b.startsAt) ||
          a.endsAt.localeCompare(b.endsAt) ||
          a.id.localeCompare(b.id),
      );
  } catch (cause) {
    throw new PersistenceError(
      'Your appointments could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}

/** Separate from period reads: subscribed only while a nonempty appointment search is open. */
export async function readSearchableCalendarEvents(
  database: OrbitDatabase,
): Promise<CalendarEvent[]> {
  try {
    return (await database.calendarEvents.toArray()).map((event) =>
      calendarEventSchema.parse(event),
    );
  } catch (cause) {
    throw new PersistenceError(
      'Your appointments could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}
