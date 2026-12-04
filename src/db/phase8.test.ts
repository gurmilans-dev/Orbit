import Dexie from 'dexie';
import { afterEach, expect, it } from 'vitest';
import { OrbitDatabase } from './db';
import { exportBackup, restoreBackup } from './backup';
import { parseBackupText } from '../lib/backup-format';
import {
  createCalendarEvent,
  updateCalendarEvent,
} from './repositories/calendar-events';
const databases: Dexie[] = [];
afterEach(async () => {
  for (const db of databases.splice(0)) await db.delete();
});
it.each([7, 8])(
  'preserves v%i account records, cursor and pending operations during the v9 upgrade',
  async (version) => {
    const name = `orbit-phase8-${crypto.randomUUID()}`;
    const current = new OrbitDatabase(name, crypto.randomUUID());
    databases.push(current);
    await current.open();
    // Derive the released v7 stores, then create an independent native v7 fixture.
    const stores = Object.fromEntries(
      current.tables.map((table) => [
        table.name,
        [
          table.schema.primKey.src,
          ...table.schema.indexes.map((index) => index.src),
        ].join(','),
      ]),
    );
    await current.delete();
    const legacy = new Dexie(name);
    legacy.version(version).stores(stores);
    await legacy.open();
    const event = {
      id: crypto.randomUUID(),
      title: 'Synthetic legacy appointment',
      startsAt: '2026-10-25T00:30:00.123Z',
      endsAt: '2026-10-25T02:30:00.456Z',
      timeZone: 'Europe/Rome',
      createdAt: '2026-10-19T09:00:00.000Z',
      updatedAt: '2026-10-19T09:00:00.000Z',
    };
    const queued = {
      sequence: 9,
      group: {
        operationId: crypto.randomUUID(),
        mutations: [
          {
            collection: 'calendarEvents',
            key: event.id,
            baseRevision: '0',
            before: null,
            after: event,
          },
        ],
      },
    };
    const request = JSON.stringify(queued.group);
    Object.assign(queued, { request });
    await legacy.table('calendarEvents').put(event);
    await legacy.table('syncOutbox').put(queued);
    await legacy.table('syncMeta').put({ key: 'cursor', value: '51' });
    legacy.close();
    await current.open();
    expect(current.verno).toBe(9);
    expect(await current.calendarEvents.get(event.id)).toEqual(event);
    expect(await current.syncOutbox.toArray()).toEqual([queued]);
    expect((await current.syncMeta.get('cursor'))?.value).toBe('51');
  },
);
it('exports locations in portable format 8 and imports older data without accepting hidden new fields in it', async () => {
  const db = new OrbitDatabase(`orbit-phase8-backup-${crypto.randomUUID()}`);
  databases.push(db);
  const event = await createCalendarEvent(db, {
    title: 'Synthetic portable meeting',
    location: 'Synthetic hall',
    startsAt: '2026-10-25T00:30:00.000Z',
    endsAt: '2026-10-25T01:30:00.000Z',
    timeZone: 'Europe/Rome',
    meetingUrl: 'https://example.test/meet',
    links: [
      {
        id: crypto.randomUUID(),
        label: 'Notes',
        url: 'https://example.test/notes',
      },
    ],
    contacts: [{ id: crypto.randomUUID(), email: 'person@example.test' }],
    reminders: [{ id: crypto.randomUUID(), minutesBefore: 15 }],
  });
  const backup = parseBackupText(await exportBackup(db));
  expect(backup.formatVersion).toBe(8);
  expect(backup.schemaVersion).toBe(9);
  await restoreBackup(db, backup);
  expect(await db.calendarEvents.get(event.id)).toEqual(event);
  await expect(
    restoreBackup(db, { ...backup, formatVersion: 6, schemaVersion: 7 }),
  ).rejects.toThrow();
  expect(await db.calendarEvents.get(event.id)).toEqual(event);
  const legacy = { ...event };
  delete legacy.location;
  await expect(
    restoreBackup(db, { ...backup, formatVersion: 7, schemaVersion: 8 }),
  ).rejects.toThrow();
  await restoreBackup(db, {
    ...backup,
    formatVersion: 7,
    schemaVersion: 8,
    data: { ...backup.data, calendarEvents: [legacy] },
  });
  expect(await db.calendarEvents.get(event.id)).toEqual(legacy);
  delete legacy.meetingUrl;
  delete legacy.links;
  delete legacy.contacts;
  delete legacy.reminders;
  await restoreBackup(db, {
    ...backup,
    formatVersion: 6,
    schemaVersion: 7,
    data: { ...backup.data, calendarEvents: [legacy] },
  });
  expect(await db.calendarEvents.get(event.id)).toEqual(legacy);
});
it('keeps extras in atomic outbox transactions, retains untouched fields and rolls back failed writes', async () => {
  const db = new OrbitDatabase(
    `orbit-phase8-outbox-${crypto.randomUUID()}`,
    crypto.randomUUID(),
  );
  databases.push(db);
  const event = await createCalendarEvent(db, {
    title: 'Synthetic queued meeting',
    startsAt: '2026-10-25T00:30:00.000Z',
    endsAt: '2026-10-25T01:30:00.000Z',
    timeZone: 'Europe/Rome',
    meetingUrl: 'https://example.test/meet',
    reminders: [{ id: crypto.randomUUID(), minutesBefore: 60 }],
  });
  expect(
    (await db.syncOutbox.toArray())[0]?.group.mutations[0]?.after?.meetingUrl,
  ).toBe(event.meetingUrl);
  await updateCalendarEvent(db, event.id, { title: 'Renamed' });
  expect((await db.calendarEvents.get(event.id))?.reminders).toEqual(
    event.reminders,
  );
  const count = await db.syncOutbox.count();
  const fail = () => {
    throw new Error('Synthetic quota');
  };
  db.calendarEvents.hook('updating', fail);
  await expect(
    updateCalendarEvent(db, event.id, { reminders: [] }),
  ).rejects.toThrow('previous details');
  db.calendarEvents.hook('updating').unsubscribe(fail);
  expect(await db.syncOutbox.count()).toBe(count);
  expect((await db.calendarEvents.get(event.id))?.reminders).toEqual(
    event.reminders,
  );
});
