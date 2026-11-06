import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OrbitDatabase } from '../db';
import { createTask, deleteTask, setTaskCompleted, updateTask } from './tasks';
import { setDailyPriority } from './daily-plans';

let database: OrbitDatabase;
beforeEach(() => {
  database = new OrbitDatabase(`orbit-daily-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  await database.delete();
});

describe('daily Top 3 transactions', () => {
  it('serializes competing selections so two connections cannot choose a fourth task', async () => {
    const tasks = await Promise.all(
      ['One', 'Two', 'Three', 'Four'].map((title) =>
        createTask(database, {
          title: `Synthetic ${title}`,
          scheduledDate: '2026-10-19',
        }),
      ),
    );
    const other = new OrbitDatabase(database.name);
    try {
      const results = await Promise.allSettled(
        tasks.map((task, index) =>
          setDailyPriority(
            index % 2 ? other : database,
            '2026-10-19',
            task.id,
            true,
          ),
        ),
      );
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(3);
      expect(
        (await database.dailyPlans.get('2026-10-19'))?.taskIds,
      ).toHaveLength(3);
    } finally {
      other.close();
    }
  });
  it('keeps dates independent and cleans only the moved/deleted task’s selections', async () => {
    const a = await createTask(database, {
      title: 'Synthetic A',
      scheduledDate: '2026-10-19',
      priority: 'high',
    });
    const b = await createTask(database, {
      title: 'Synthetic B',
      scheduledDate: '2026-10-19',
    });
    const c = await createTask(database, {
      title: 'Synthetic C',
      scheduledDate: '2026-10-20',
    });
    await setDailyPriority(database, '2026-10-19', a.id, true);
    await setDailyPriority(database, '2026-10-19', b.id, true);
    await setDailyPriority(database, '2026-10-20', c.id, true);
    await expect(
      setDailyPriority(database, '2026-10-20', a.id, true),
    ).rejects.toThrow('scheduled for this day');
    await setTaskCompleted(database, a.id, true);
    expect((await database.dailyPlans.get('2026-10-19'))?.taskIds).toContain(
      a.id,
    );
    await updateTask(database, a.id, { scheduledDate: '2026-10-20' });
    expect((await database.dailyPlans.get('2026-10-19'))?.taskIds).toEqual([
      b.id,
    ]);
    expect((await database.dailyPlans.get('2026-10-20'))?.taskIds).toEqual([
      c.id,
    ]);
    expect((await database.tasks.get(a.id))?.priority).toBe('high');
    await deleteTask(database, b.id);
    expect(await database.dailyPlans.get('2026-10-19')).toBeUndefined();
  });
  it('rolls back selection cleanup when the related task update fails', async () => {
    const task = await createTask(database, {
      title: 'Synthetic rollback',
      scheduledDate: '2026-10-19',
    });
    await setDailyPriority(database, '2026-10-19', task.id, true);
    const fail = () => {
      throw new Error('Synthetic update failure');
    };
    database.tasks.hook('updating', fail);
    await expect(
      updateTask(database, task.id, { scheduledDate: undefined }),
    ).rejects.toThrow();
    database.tasks.hook('updating').unsubscribe(fail);
    expect((await database.tasks.get(task.id))?.scheduledDate).toBe(
      '2026-10-19',
    );
    expect((await database.dailyPlans.get('2026-10-19'))?.taskIds).toEqual([
      task.id,
    ]);
    await setDailyPriority(database, '2026-10-19', task.id, false);
    expect(await database.dailyPlans.count()).toBe(0);
  });
});
