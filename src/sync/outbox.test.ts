import { afterEach, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db/db';
import { createTask, updateTask, deleteTask } from '../db/repositories/tasks';
import { setDailyPriority } from '../db/repositories/daily-plans';
import { exportBackup, restoreBackup } from '../db/backup';

const databases: OrbitDatabase[] = [];
function accountDatabase() {
  const db = new OrbitDatabase(
    `orbit-test-sync-${crypto.randomUUID()}`,
    crypto.randomUUID(),
  );
  databases.push(db);
  return db;
}
afterEach(async () => {
  vi.restoreAllMocks();
  for (const db of databases.splice(0)) await db.delete();
});
it('commits related records and one durable outbox group atomically, including derived daily-plan changes', async () => {
  const db = accountDatabase();
  const task = await createTask(db, {
    title: 'Synthetic grouped task',
    scheduledDate: '2026-10-19',
  });
  await setDailyPriority(db, '2026-10-19', task.id, true);
  await updateTask(db, task.id, { scheduledDate: '2026-10-20' });
  const groups = await db.syncOutbox.orderBy('sequence').toArray();
  expect(groups).toHaveLength(3);
  expect(groups[2]?.group.mutations.map((m) => m.collection).sort()).toEqual([
    'dailyPlans',
    'tasks',
  ]);
  expect(
    groups[2]?.group.mutations.find((m) => m.collection === 'dailyPlans')
      ?.after,
  ).toBeNull();
  db.close();
  await db.open();
  expect(await db.syncOutbox.count()).toBe(3);
  expect((await db.tasks.get(task.id))?.scheduledDate).toBe('2026-10-20');
});
it('rolls back domain writes when the outbox cannot be written', async () => {
  const db = accountDatabase();
  await db.open();
  // Bound to the actual object store by the failure-injection wrapper below.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const native = IDBObjectStore.prototype.add;
  vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
    this: IDBObjectStore,
    ...args: Parameters<IDBObjectStore['add']>
  ) {
    if (this.name === 'syncOutbox')
      throw new DOMException('Synthetic full disk', 'QuotaExceededError');
    return native.apply(this, args);
  });
  await expect(createTask(db, { title: 'Must roll back' })).rejects.toThrow();
  expect(await db.tasks.count()).toBe(0);
  expect(await db.syncOutbox.count()).toBe(0);
});
it('captures bulk mutations and deletion ranges and does not enqueue a failed domain transaction', async () => {
  const db = accountDatabase();
  const one = await createTask(db, { title: 'One' });
  const two = await createTask(db, { title: 'Two' });
  await db.tasks.clear();
  const groups = await db.syncOutbox.orderBy('sequence').toArray();
  expect(
    groups
      .at(-1)
      ?.group.mutations.map((m) => m.key)
      .sort(),
  ).toEqual([one.id, two.id].sort());
  expect(groups.at(-1)?.group.mutations.every((m) => m.after === null)).toBe(
    true,
  );
  const count = await db.syncOutbox.count();
  await expect(
    db.transaction('rw', db.tasks, async () => {
      await db.tasks.add(one);
      throw new Error('Synthetic rollback');
    }),
  ).rejects.toThrow();
  expect(await db.tasks.count()).toBe(0);
  expect(await db.syncOutbox.count()).toBe(count);
});
it('exports portable format 5 without sync machinery and refuses an unguarded signed-in restore', async () => {
  const db = accountDatabase();
  await createTask(db, { title: 'Portable task' });
  const text = await exportBackup(db);
  const backup: unknown = JSON.parse(text);
  expect(backup).toMatchObject({ formatVersion: 8, schemaVersion: 9 });
  expect(text).not.toContain('syncOutbox');
  expect(text).not.toContain('csrf');
  await expect(restoreBackup(db, backup)).rejects.toThrow(
    'Account replacement',
  );
  expect(await db.tasks.count()).toBe(1);
  await deleteTask(db, (await db.tasks.toArray())[0]!.id);
});
