import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  readCalendarEvents,
  readSearchableCalendarEvents,
} from './calendar-events';

let database: OrbitDatabase;
beforeEach(() => {
  database = new OrbitDatabase(`orbit-events-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});
const draft = {
  title: 'Synthetic appointment',
  description: 'Keep this context',
  startsAt: '2026-10-19T08:00:00.123Z',
  endsAt: '2026-10-19T09:00:00.456Z',
  timeZone: 'Europe/Rome',
};
describe('calendar event persistence', () => {
  it('reads distant appointments independently of the visible calendar interval and preserves corrupt records on failure', async () => {
    const record = await createCalendarEvent(database, {
      ...draft,
      startsAt: '2028-01-01T08:00:00.000Z',
      endsAt: '2028-01-01T09:00:00.000Z',
    });
    expect(
      await readCalendarEvents(
        database,
        '2026-10-19T00:00:00.000Z',
        '2026-10-20T00:00:00.000Z',
      ),
    ).toEqual([]);
    expect(await readSearchableCalendarEvents(database)).toEqual([record]);
    await database.calendarEvents.update(record.id, {
      startsAt: 'synthetic-invalid-instant',
    });
    await expect(readSearchableCalendarEvents(database)).rejects.toThrow(
      'could not be loaded',
    );
    expect((await database.calendarEvents.get(record.id))?.startsAt).toBe(
      'synthetic-invalid-instant',
    );
  });
  it('creates, edits and reopens stable instants, timezone and unrelated fields', async () => {
    const event = await createCalendarEvent(database, draft);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-20T10:00:00.000Z'));
    await updateCalendarEvent(database, event.id, {
      title: 'Edited synthetic appointment',
    });
    database.close();
    await database.open();
    expect(await database.calendarEvents.get(event.id)).toEqual({
      ...event,
      title: 'Edited synthetic appointment',
      updatedAt: '2026-10-20T10:00:00.000Z',
    });
  });
  it('rejects invalid edits and preserves the previous record when a write fails', async () => {
    const event = await createCalendarEvent(database, draft);
    await expect(
      updateCalendarEvent(database, event.id, {
        endsAt: '2026-10-19T07:00:00.000Z',
      }),
    ).rejects.toThrow();
    const fail = () => {
      throw new DOMException('Synthetic quota', 'QuotaExceededError');
    };
    database.calendarEvents.hook('updating', fail);
    await expect(
      updateCalendarEvent(database, event.id, {
        title: 'Uncommitted synthetic edit',
      }),
    ).rejects.toThrow('previous details are unchanged');
    database.calendarEvents.hook('updating').unsubscribe(fail);
    expect(await database.calendarEvents.get(event.id)).toEqual(event);
  });
  it('surfaces creation/deletion failures and commits deletion only when persistence succeeds', async () => {
    const event = await createCalendarEvent(database, draft);
    const fail = () => {
      throw new Error('Synthetic event write failure');
    };
    database.calendarEvents.hook('creating', fail);
    await expect(createCalendarEvent(database, draft)).rejects.toThrow(
      'could not be saved',
    );
    database.calendarEvents.hook('creating').unsubscribe(fail);
    database.calendarEvents.hook('deleting', fail);
    await expect(deleteCalendarEvent(database, event.id)).rejects.toThrow(
      'could not be deleted',
    );
    database.calendarEvents.hook('deleting').unsubscribe(fail);
    expect(await database.calendarEvents.count()).toBe(1);
    await deleteCalendarEvent(database, event.id);
    expect(await database.calendarEvents.count()).toBe(0);
  });
  it('queries overlapping intervals chronologically without losing cross-week or concurrent events', async () => {
    const spanning = await createCalendarEvent(database, {
      ...draft,
      startsAt: '2026-10-18T20:00:00.000Z',
      endsAt: '2026-10-20T00:00:00.000Z',
    });
    const later = await createCalendarEvent(database, {
      ...draft,
      startsAt: '2026-10-19T08:15:00.000Z',
    });
    const earlier = await createCalendarEvent(database, draft);
    await createCalendarEvent(database, {
      ...draft,
      startsAt: '2026-10-18T18:00:00.000Z',
      endsAt: '2026-10-18T22:00:00.000Z',
    });
    await createCalendarEvent(database, {
      ...draft,
      startsAt: '2026-10-25T23:00:00.000Z',
      endsAt: '2026-10-26T00:00:00.000Z',
    });
    expect(
      await readCalendarEvents(
        database,
        '2026-10-18T22:00:00.000Z',
        '2026-10-25T23:00:00.000Z',
      ),
    ).toEqual([spanning, earlier, later]);
    expect(
      await readCalendarEvents(
        database,
        '2026-11-01T00:00:00.000Z',
        '2026-11-02T00:00:00.000Z',
      ),
    ).toEqual([]);
    expect(
      await readCalendarEvents(database, draft.startsAt, draft.startsAt),
    ).toEqual([]);
  });
  it('reports corrupt matching records without deleting them', async () => {
    const event = await createCalendarEvent(database, draft);
    await database.calendarEvents.update(event.id, { title: ' ' });
    await expect(
      readCalendarEvents(
        database,
        '2026-10-19T00:00:00.000Z',
        '2026-10-20T00:00:00.000Z',
      ),
    ).rejects.toThrow('could not be loaded');
    expect((await database.calendarEvents.get(event.id))?.title).toBe(' ');
  });
});
