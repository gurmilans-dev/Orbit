import { z } from 'zod';
import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import {
  calendarEventDraftSchema,
  calendarEventSchema,
  type CalendarEvent,
  type CalendarEventDraft,
} from '../../types/domain';

export interface CalendarImportEntry {
  id: string;
  draft: CalendarEventDraft;
}
export function calendarImportFingerprint(event: CalendarEventDraft): string {
  return JSON.stringify([
    event.title
      .normalize('NFC')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('en'),
    event.startsAt,
    event.endsAt,
  ]);
}

/** Recheck duplicates in the write transaction, including concurrent imports in other tabs. */
export async function importCalendarEvents(
  database: OrbitDatabase,
  entries: readonly CalendarImportEntry[],
): Promise<{ imported: number; skipped: number }> {
  if (entries.length > 500)
    throw new RangeError('Too many imported appointments');
  const now = new Date().toISOString();
  const records = entries.map(({ id, draft }) =>
    calendarEventSchema.parse({
      ...calendarEventDraftSchema.parse(draft),
      id: z.uuid().parse(id),
      createdAt: now,
      updatedAt: now,
    }),
  );
  try {
    return await database.transaction(
      'rw',
      database.calendarEvents,
      async () => {
        const existing = (await database.calendarEvents.toArray()).map(
          (record) => calendarEventSchema.parse(record),
        );
        const ids = new Set(existing.map((record) => record.id));
        const fingerprints = new Set(existing.map(calendarImportFingerprint));
        const additions: CalendarEvent[] = [];
        for (const record of records) {
          const fingerprint = calendarImportFingerprint(record);
          if (ids.has(record.id) || fingerprints.has(fingerprint)) continue;
          ids.add(record.id);
          fingerprints.add(fingerprint);
          additions.push(record);
        }
        // The outbox middleware captures the whole batch in this same atomic commit.
        if (additions.length) await database.calendarEvents.bulkAdd(additions);
        return {
          imported: additions.length,
          skipped: records.length - additions.length,
        };
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'No appointments were imported. Keep the preview and try again.',
      cause,
    );
  }
}
