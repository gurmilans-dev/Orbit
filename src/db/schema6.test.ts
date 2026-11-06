import Dexie from 'dexie';
import { afterEach, expect, it, vi } from 'vitest';
import { DATABASE_STORES, OrbitDatabase } from './db';
import { taskSchema } from '../types/domain';
const databases: Dexie[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const db of databases.splice(0)) await db.delete();
});
it('upgrades an actual v5 database additively and rolls back failed v6 store creation', async () => {
  const name = `orbit-v5-upgrade-${crypto.randomUUID()}`;
  const legacy = new Dexie(name);
  databases.push(legacy);
  legacy.version(5).stores({
    ...DATABASE_STORES,
    dailyPlans: 'date, *taskIds',
    habits: 'id, status',
    habitCompletions: 'id, habitId, &[habitId+date], date',
    calendarEvents: 'id, endsAt',
    rewards: 'id, status, condition.sourceId',
    rewardRedemptions: 'id, rewardId, &[rewardId+period], redeemedAt',
    weeklyReviews: 'id, &weekStartDate',
    tasks:
      'id, projectId, scheduledDate, dueDate, priority, status, completedAt',
  });
  const task = taskSchema.parse({
    id: crypto.randomUUID(),
    title: 'Synthetic v5 completed task',
    status: 'completed',
    priority: 'high',
    scheduledDate: '0001-01-01',
    completedAt: '2026-10-19T08:00:00.123Z',
    createdAt: '2026-10-19T08:00:00.001Z',
    updatedAt: '2026-10-19T08:00:00.123Z',
  });
  await legacy.table('tasks').add(task);
  legacy.close();
  const current = new OrbitDatabase(name);
  // Invoked with the actual IDBDatabase receiver below.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const native = IDBDatabase.prototype.createObjectStore;
  const failure = vi
    .spyOn(IDBDatabase.prototype, 'createObjectStore')
    .mockImplementation(function (this: IDBDatabase, store, options) {
      if (store === 'syncMeta')
        throw new DOMException('Synthetic failed v6 migration', 'AbortError');
      return native.call(this, store, options);
    });
  await expect(current.open()).rejects.toThrow();
  failure.mockRestore();
  await legacy.open();
  expect(legacy.verno).toBe(5);
  expect(await legacy.table('tasks').get(task.id)).toEqual(task);
  expect(legacy.tables.some((t) => t.name.startsWith('sync'))).toBe(false);
  legacy.close();
  await current.open();
  expect(current.verno).toBe(8);
  expect(await current.tasks.get(task.id)).toEqual(task);
  expect(await current.syncOutbox.count()).toBe(0);
  current.close();
});
