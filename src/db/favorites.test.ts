import Dexie from 'dexie';
import { afterEach, expect, it } from 'vitest';
import { DATABASE_STORES, OrbitDatabase } from './db';
import {
  createTask,
  setTaskFavorite,
  setTaskCompleted,
  updateTask,
} from './repositories/tasks';
import { exportBackup, restoreBackup } from './backup';
import { parseBackupText } from '../lib/backup-format';

const databases: Dexie[] = [];
afterEach(async () => {
  for (const db of databases.splice(0)) await db.delete();
});
function database(accountId?: string) {
  const db = new OrbitDatabase(
    `orbit-favorites-${crypto.randomUUID()}`,
    accountId,
  );
  databases.push(db);
  return db;
}
it('upgrades a released v6 namespace without rewriting tasks, legacy plans or queued operations', async () => {
  const legacy = new Dexie(`orbit-v6-favorites-${crypto.randomUUID()}`);
  databases.push(legacy);
  legacy.version(6).stores({
    ...DATABASE_STORES,
    tasks:
      'id, projectId, scheduledDate, dueDate, priority, status, completedAt',
    dailyPlans: 'date, *taskIds',
    habits: 'id, status',
    habitCompletions: 'id, habitId, &[habitId+date], date',
    calendarEvents: 'id, endsAt',
    rewards: 'id, status, condition.sourceId',
    rewardRedemptions: 'id, rewardId, &[rewardId+period], redeemedAt',
    weeklyReviews: 'id, &weekStartDate',
    syncOutbox: '++sequence, &group.operationId, conflictId',
    syncVersions: 'address',
    syncMeta: 'key',
    syncConflicts: 'id',
  });
  const task = {
    id: crypto.randomUUID(),
    title: 'Synthetic v6 task',
    priority: 'none',
    status: 'open',
    scheduledDate: '2026-10-22',
    createdAt: '2026-10-22T08:00:00.000Z',
    updatedAt: '2026-10-22T08:00:00.000Z',
  };
  const plan = {
    date: '2026-10-22',
    taskIds: [task.id],
    updatedAt: task.updatedAt,
  };
  const queued = {
    sequence: 3,
    group: {
      operationId: crypto.randomUUID(),
      mutations: [
        {
          collection: 'tasks',
          key: task.id,
          baseRevision: '0',
          before: null,
          after: task,
        },
      ],
    },
  };
  await legacy.table('tasks').add(task);
  await legacy.table('dailyPlans').add(plan);
  await legacy.table('syncOutbox').add(queued);
  await legacy.table('syncMeta').put({ key: 'cursor', value: '42' });
  legacy.close();
  const current = new OrbitDatabase(legacy.name, crypto.randomUUID());
  await current.open();
  expect(current.verno).toBe(8);
  expect(await current.tasks.get(task.id)).toEqual(task);
  expect(await current.dailyPlans.get(plan.date)).toEqual(plan);
  expect(await current.syncOutbox.toArray()).toEqual([queued]);
  expect(await current.syncMeta.get('cursor')).toEqual({
    key: 'cursor',
    value: '42',
  });
  current.close();
});
it('stores unlimited favourites atomically in the account outbox and preserves them across task lifecycle changes', async () => {
  const db = database(crypto.randomUUID());
  const tasks = await Promise.all(
    Array.from({ length: 5 }, (_, index) =>
      createTask(db, {
        title: `Synthetic favourite ${index}`,
        scheduledDate: '2026-10-22',
      }),
    ),
  );
  await db.syncOutbox.clear();
  await Promise.all(tasks.map((task) => setTaskFavorite(db, task.id, true)));
  expect((await db.tasks.toArray()).every((task) => task.favorite)).toBe(true);
  const groups = await db.syncOutbox.toArray();
  expect(groups).toHaveLength(5);
  expect(
    groups.every((entry) => entry.group.mutations[0]?.after?.favorite === true),
  ).toBe(true);
  const first = tasks[0]!;
  const before = await db.tasks.get(first.id);
  await setTaskFavorite(db, first.id, true);
  expect(await db.tasks.get(first.id)).toEqual(before);
  expect(await db.syncOutbox.count()).toBe(5);
  await updateTask(db, first.id, {
    scheduledDate: '2026-10-25',
    title: 'Moved favourite',
  });
  await setTaskCompleted(db, first.id, true);
  expect(await db.tasks.get(first.id)).toMatchObject({
    favorite: true,
    status: 'completed',
    scheduledDate: '2026-10-25',
    id: first.id,
  });
  await setTaskCompleted(db, first.id, false);
  await setTaskFavorite(db, first.id, false);
  expect(await db.tasks.get(first.id)).toMatchObject({
    favorite: false,
    status: 'open',
  });
  const fail = () => {
    throw new Error('Synthetic failed favourite write');
  };
  const count = await db.syncOutbox.count();
  db.tasks.hook('updating', fail);
  await expect(setTaskFavorite(db, first.id, true)).rejects.toThrow(
    'favourite could not be saved',
  );
  db.tasks.hook('updating').unsubscribe(fail);
  expect((await db.tasks.get(first.id))?.favorite).toBe(false);
  expect(await db.syncOutbox.count()).toBe(count);
});
it('roundtrips favourites in format 6, imports format 5 and rejects pretending new fields are an older format', async () => {
  const db = database();
  const task = await createTask(db, { title: 'Synthetic portable favourite' });
  await setTaskFavorite(db, task.id, true);
  const backup = parseBackupText(await exportBackup(db));
  expect(backup).toMatchObject({ formatVersion: 7, schemaVersion: 8 });
  await restoreBackup(db, backup);
  expect((await db.tasks.get(task.id))?.favorite).toBe(true);
  const forged = { ...backup, formatVersion: 5, schemaVersion: 6 };
  await expect(restoreBackup(db, forged)).rejects.toThrow();
  expect((await db.tasks.get(task.id))?.favorite).toBe(true);
  const legacy = { ...forged, data: { ...backup.data, tasks: [task] } };
  await restoreBackup(db, legacy);
  expect(await db.tasks.get(task.id)).toEqual(task);
});
