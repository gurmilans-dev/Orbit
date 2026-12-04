import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import { DATABASE_STORES, OrbitDatabase } from './db';
import { createCalendarEvent } from './repositories/calendar-events';
import { createTask, readTask } from './repositories/tasks';
import {
  taskSchema,
  goalSchema,
  projectSchema,
  inboxItemSchema,
  habitSchema,
  habitCompletionSchema,
} from '../types/domain';

let database: OrbitDatabase;
beforeEach(() => {
  database = new OrbitDatabase(`orbit-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  await database.delete();
});

describe('local data foundation', () => {
  it('opens the eleven current stores without seed records', async () => {
    await database.open();
    expect(database.verno).toBe(9);
    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'calendarEvents',
      'dailyPlans',
      'goals',
      'habitCompletions',
      'habits',
      'inboxItems',
      'projects',
      'rewardRedemptions',
      'rewards',
      'syncConflicts',
      'syncMeta',
      'syncOutbox',
      'syncVersions',
      'tasks',
      'weeklyReviews',
    ]);
    expect(await database.tasks.count()).toBe(0);
  });

  it('persists independent tasks across closing/reopening without changing their civil dates', async () => {
    const task = await createTask(database, {
      title: 'Synthetic task',
      scheduledDate: '2026-03-29',
      dueDate: '2026-04-01',
    });
    database.close();
    await database.open();
    expect(await readTask(database, task.id)).toEqual(task);
    expect(task.projectId).toBeUndefined();
    expect(task.scheduledDate).not.toBe(task.dueDate);
  });

  it('rejects malformed input and missing relationships before committing a task', async () => {
    await expect(
      createTask(database, { title: ' ', scheduledDate: '2026-02-30' }),
    ).rejects.toThrow();
    await expect(
      createTask(database, {
        title: 'Synthetic linked task',
        projectId: crypto.randomUUID(),
      }),
    ).rejects.toThrow('could not be saved');
    expect(await database.tasks.count()).toBe(0);
  });

  it('surfaces a quota failure and rolls back instead of replacing existing records', async () => {
    const existing = await createTask(database, {
      title: 'Existing synthetic record',
    });
    const rejectWrite = () => {
      throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
    };
    database.tasks.hook('creating', rejectWrite);
    await expect(
      createTask(database, { title: 'Uncommitted synthetic record' }),
    ).rejects.toThrow('could not be saved');
    database.tasks.hook('creating').unsubscribe(rejectWrite);
    expect(await database.tasks.toArray()).toEqual([existing]);
  });

  it('surfaces corrupt persisted data without deleting it', async () => {
    const task = await createTask(database, { title: 'Synthetic record' });
    await database.tasks.update(task.id, { scheduledDate: 'not-a-date' });
    await expect(readTask(database, task.id)).rejects.toThrow(
      'could not be read',
    );
    expect((await database.tasks.get(task.id))?.scheduledDate).toBe(
      'not-a-date',
    );
  });

  it.each([1, 2, 3, 4])(
    'upgrades actual v%s records to v6 without changing any original fields',
    async (version) => {
      const legacy = new Dexie(database.name);
      legacy.version(1).stores(DATABASE_STORES);
      if (version >= 2)
        legacy.version(2).stores({ dailyPlans: 'date, *taskIds' });
      if (version >= 3)
        legacy.version(3).stores({
          habits: 'id, status',
          habitCompletions: 'id, habitId, &[habitId+date]',
        });
      if (version >= 4)
        legacy.version(4).stores({ calendarEvents: 'id, endsAt' });
      const now = new Date().toISOString();
      const goalId = crypto.randomUUID();
      const projectId = crypto.randomUUID();
      const goal = {
        id: goalId,
        title: 'Synthetic legacy goal',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      const project = {
        id: projectId,
        goalId,
        title: 'Synthetic legacy project',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      const task = taskSchema.parse({
        id: crypto.randomUUID(),
        projectId,
        title: 'Synthetic legacy task',
        status: 'completed',
        completedAt: now,
        priority: 'high',
        scheduledDate: '2026-03-29',
        dueDate: '2026-04-01',
        createdAt: now,
        updatedAt: now,
      });
      const inbox = {
        id: crypto.randomUUID(),
        content: 'Synthetic legacy capture',
        status: 'processed',
        createdAt: now,
        updatedAt: now,
      };
      await legacy.table('goals').add(goal);
      await legacy.table('projects').add(project);
      await legacy.table('tasks').add(task);
      await legacy.table('inboxItems').add(inbox);
      const plan = { date: '2026-03-29', taskIds: [task.id], updatedAt: now };
      if (version >= 2) await legacy.table('dailyPlans').add(plan);
      const habit = habitSchema.parse({
        id: crypto.randomUUID(),
        title: 'Synthetic legacy routine',
        schedule: { kind: 'daily' },
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
      const completion = habitCompletionSchema.parse({
        id: crypto.randomUUID(),
        habitId: habit.id,
        date: '2026-03-29',
        completedAt: now,
      });
      if (version >= 3) {
        await legacy.table('habits').add(habit);
        await legacy.table('habitCompletions').add(completion);
      }
      legacy.close();
      await database.open();
      expect(database.verno).toBe(9);
      expect(await database.goals.get(goalId)).toEqual(goal);
      expect(await database.projects.get(projectId)).toEqual(project);
      expect(await database.tasks.get(task.id)).toEqual(task);
      expect(await database.inboxItems.get(inbox.id)).toEqual(inbox);
      expect(await database.dailyPlans.toArray()).toEqual(
        version >= 2 ? [plan] : [],
      );
      expect(await database.habits.toArray()).toEqual(
        version >= 3 ? [habit] : [],
      );
      expect(await database.habitCompletions.toArray()).toEqual(
        version >= 3 ? [completion] : [],
      );
      expect(await database.calendarEvents.count()).toBe(0);
      const event = await createCalendarEvent(database, {
        title: 'Synthetic migrated appointment',
        startsAt: '2026-10-19T08:00:00.000Z',
        endsAt: '2026-10-19T09:00:00.000Z',
        timeZone: 'Europe/Rome',
      });
      expect(await database.calendarEvents.get(event.id)).toEqual(event);
    },
  );

  it('rolls back an aborted v4 upgrade and leaves the old version and records readable', async () => {
    const legacy = new Dexie(database.name);
    legacy.version(1).stores(DATABASE_STORES);
    legacy.version(2).stores({ dailyPlans: 'date, *taskIds' });
    legacy.version(3).stores({
      habits: 'id, status',
      habitCompletions: 'id, habitId, &[habitId+date]',
    });
    const now = new Date().toISOString();
    const task = taskSchema.parse({
      id: crypto.randomUUID(),
      title: 'Synthetic aborted migration',
      status: 'open',
      priority: 'none',
      createdAt: now,
      updatedAt: now,
    });
    await legacy.table('tasks').add(task);
    legacy.close();
    // Deliberately capture the native method for a bound failure-injection wrapper.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const create = IDBDatabase.prototype.createObjectStore;
    const failure = vi
      .spyOn(IDBDatabase.prototype, 'createObjectStore')
      .mockImplementation(function (this: IDBDatabase, name, options) {
        if (name === 'calendarEvents')
          throw new DOMException('Synthetic migration failure', 'AbortError');
        return create.call(this, name, options);
      });
    try {
      await expect(database.open()).rejects.toThrow();
    } finally {
      failure.mockRestore();
    }
    try {
      await legacy.open();
      expect(legacy.verno).toBe(3);
      expect(await legacy.table('tasks').get(task.id)).toEqual(task);
      expect(legacy.tables.map((table) => table.name)).not.toContain(
        'calendarEvents',
      );
    } finally {
      legacy.close();
    }
  });

  it('refuses a newer schema and preserves its records', async () => {
    const task = await createTask(database, {
      title: 'Synthetic future fixture',
    });
    database.close();
    const future = new Dexie(database.name);
    future.version(1).stores(DATABASE_STORES);
    future.version(2).stores({ dailyPlans: 'date, *taskIds' });
    future.version(3).stores({
      habits: 'id, status',
      habitCompletions: 'id, habitId, &[habitId+date]',
    });
    future.version(4).stores({ calendarEvents: 'id, endsAt' });
    future.version(10).stores({
      tasks:
        'id, projectId, scheduledDate, dueDate, priority, status, updatedAt',
    });
    try {
      await future.open();
      future.close();
      let failure: unknown;
      try {
        await database.open();
      } catch (error) {
        failure = error;
      }
      expect(failure).toMatchObject({ name: 'VersionError' });
      await future.open();
      expect(await future.table('tasks').get(task.id)).toEqual(task);
    } finally {
      future.close();
    }
  });

  it('validates completion consistency and permits independent goals/projects', () => {
    const now = new Date().toISOString();
    const base = {
      id: crypto.randomUUID(),
      title: 'Synthetic record',
      createdAt: now,
      updatedAt: now,
    };
    expect(goalSchema.safeParse({ ...base, status: 'active' }).success).toBe(
      true,
    );
    expect(projectSchema.safeParse({ ...base, status: 'active' }).success).toBe(
      true,
    );
    expect(
      inboxItemSchema.safeParse({
        ...base,
        content: 'Synthetic capture',
        status: 'unprocessed',
      }).success,
    ).toBe(true);
    expect(taskSchema.safeParse({ ...base, status: 'completed' }).success).toBe(
      false,
    );
    expect(
      taskSchema.safeParse({ ...base, status: 'completed', completedAt: now })
        .success,
    ).toBe(true);
  });
});
