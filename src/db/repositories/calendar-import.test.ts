import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import { createCalendarEvent, updateCalendarEvent } from './calendar-events';
import { importCalendarEvents } from './calendar-import';

let db: OrbitDatabase;
beforeEach(() => {
  db = new OrbitDatabase(
    `orbit-ics-test-${crypto.randomUUID()}`,
    crypto.randomUUID(),
  );
});
afterEach(async () => {
  await db.delete();
});
const entry = (title: string) => ({
  id: crypto.randomUUID(),
  draft: {
    title,
    startsAt: '2026-12-02T09:00:00.000Z',
    endsAt: '2026-12-02T10:00:00.000Z',
    timeZone: 'Europe/Rome',
    meetingUrl: 'https://example.test/meeting',
    reminders: [],
  },
});
it('commits an import and its durable outbox as one group, survives reopening and remains idempotent', async () => {
  const entries = [entry('Synthetic one'), entry('Synthetic two')];
  expect(await importCalendarEvents(db, entries)).toEqual({
    imported: 2,
    skipped: 0,
  });
  const groups = await db.syncOutbox.toArray();
  expect(groups).toHaveLength(1);
  expect(groups[0]?.group.mutations).toHaveLength(2);
  db.close();
  await db.open();
  expect(await importCalendarEvents(db, entries)).toEqual({
    imported: 0,
    skipped: 2,
  });
  expect(await db.calendarEvents.count()).toBe(2);
  expect(await db.syncOutbox.count()).toBe(1);
});
it('preserves edited imported records and detects manually created equivalents without overwriting fields', async () => {
  const item = entry('Synthetic meeting');
  await importCalendarEvents(db, [item]);
  await updateCalendarEvent(db, item.id, {
    title: 'User-owned edited title',
    description: 'Keep my private notes',
  });
  expect(await importCalendarEvents(db, [item])).toEqual({
    imported: 0,
    skipped: 1,
  });
  expect(await db.calendarEvents.get(item.id)).toMatchObject({
    title: 'User-owned edited title',
    description: 'Keep my private notes',
  });
  const manual = entry(' Another   synthetic appointment ');
  await createCalendarEvent(db, {
    ...manual.draft,
    title: 'another synthetic appointment',
  });
  expect(await importCalendarEvents(db, [manual])).toEqual({
    imported: 0,
    skipped: 1,
  });
});
it('serializes competing imports without duplicating appointments or outbox groups', async () => {
  const item = entry('Concurrent synthetic invitation');
  const results = await Promise.all([
    importCalendarEvents(db, [item]),
    importCalendarEvents(db, [item]),
  ]);
  expect(results.map((result) => result.imported).sort()).toEqual([0, 1]);
  expect(await db.calendarEvents.count()).toBe(1);
  expect(await db.syncOutbox.count()).toBe(1);
});
it('rolls back the entire batch and outbox when a record or outbox write fails, retaining pre-existing records', async () => {
  const initial = await createCalendarEvent(
    db,
    entry('Existing synthetic record').draft,
  );
  const entries = [
    entry('First imported record'),
    entry('Fail imported record'),
  ];
  const failRecord = (_key: unknown, object: { title: string }) => {
    if (object.title === 'Fail imported record')
      throw new Error('Synthetic quota failure');
  };
  db.calendarEvents.hook('creating', failRecord);
  await expect(importCalendarEvents(db, entries)).rejects.toThrow(
    'No appointments were imported',
  );
  db.calendarEvents.hook('creating').unsubscribe(failRecord);
  expect(await db.calendarEvents.toArray()).toEqual([initial]);
  expect(await db.syncOutbox.count()).toBe(1);
  // Outbox capture writes through DBCore, below the public table hooks.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const nativeAdd = IDBObjectStore.prototype.add;
  const failOutbox = vi
    .spyOn(IDBObjectStore.prototype, 'add')
    .mockImplementation(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['add']>
    ) {
      if (this.name === 'syncOutbox')
        throw new Error('Synthetic outbox failure');
      return nativeAdd.apply(this, args);
    });
  await expect(importCalendarEvents(db, entries)).rejects.toThrow();
  failOutbox.mockRestore();
  expect(await db.calendarEvents.toArray()).toEqual([initial]);
  expect(await db.syncOutbox.count()).toBe(1);
  expect(await importCalendarEvents(db, entries)).toEqual({
    imported: 2,
    skipped: 0,
  });
});
it('validates every draft before writing and keeps the existing backup-compatible record shape', async () => {
  const good = entry('Valid synthetic appointment');
  await expect(
    importCalendarEvents(db, [
      good,
      {
        ...entry('Invalid'),
        draft: { ...good.draft, endsAt: good.draft.startsAt },
      },
    ]),
  ).rejects.toThrow();
  expect(await db.calendarEvents.count()).toBe(0);
  expect(await db.syncOutbox.count()).toBe(0);
  await importCalendarEvents(db, [good]);
  expect(
    Object.keys((await db.calendarEvents.toArray())[0] ?? {}).sort(),
  ).toEqual(
    [
      'id',
      'title',
      'startsAt',
      'endsAt',
      'timeZone',
      'meetingUrl',
      'reminders',
      'createdAt',
      'updatedAt',
    ].sort(),
  );
});
