import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import { completedTasksInWeek } from '../../features/review/review-rules';
import {
  createTask,
  deleteTask,
  readTask,
  setTaskCompleted,
  updateTask,
} from './tasks';

let database: OrbitDatabase;
beforeEach(() => {
  database = new OrbitDatabase(`orbit-tasks-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});

describe('task lifecycle', () => {
  it('trims titles and preserves optional relationships and fields on partial edits', async () => {
    const projectId = crypto.randomUUID();
    const now = new Date().toISOString();
    await database.projects.add({
      id: projectId,
      title: 'Synthetic project',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    const task = await createTask(database, {
      title: '  Synthetic task  ',
      description: 'Keep this description',
      projectId,
      priority: 'high',
      scheduledDate: '2026-03-29',
      dueDate: '2026-04-02',
    });
    expect(task.title).toBe('Synthetic task');
    await updateTask(database, task.id, { title: 'Edited synthetic task' });
    expect(await readTask(database, task.id)).toMatchObject({
      title: 'Edited synthetic task',
      id: task.id,
      createdAt: task.createdAt,
      description: task.description,
      priority: 'high',
      projectId,
      dueDate: '2026-04-02',
      scheduledDate: '2026-03-29',
    });
    await updateTask(database, task.id, { scheduledDate: undefined });
    expect((await readTask(database, task.id))?.scheduledDate).toBeUndefined();
  });
  it('completes and reopens atomically with consistent timestamps', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-19T10:00:00Z'));
    const task = await createTask(database, { title: 'Synthetic task' });
    vi.setSystemTime(new Date('2026-10-19T11:00:00Z'));
    await setTaskCompleted(database, task.id, true);
    expect(await readTask(database, task.id)).toMatchObject({
      status: 'completed',
      completedAt: '2026-10-19T11:00:00.000Z',
      updatedAt: '2026-10-19T11:00:00.000Z',
    });
    vi.setSystemTime(new Date('2026-10-19T12:00:00Z'));
    await setTaskCompleted(database, task.id, false);
    const reopened = await readTask(database, task.id);
    expect(reopened?.status).toBe('open');
    expect(reopened?.completedAt).toBeUndefined();
    expect(reopened?.updatedAt).toBe('2026-10-19T12:00:00.000Z');
  });
  it('rejects invalid edits and rolls back a failed status write', async () => {
    const task = await createTask(database, { title: 'Synthetic task' });
    await expect(
      updateTask(database, task.id, { title: ' ' }),
    ).rejects.toThrow();
    const fail = () => {
      throw new DOMException('Synthetic quota', 'QuotaExceededError');
    };
    database.tasks.hook('updating', fail);
    await expect(setTaskCompleted(database, task.id, true)).rejects.toThrow(
      'could not be saved',
    );
    database.tasks.hook('updating').unsubscribe(fail);
    expect(await readTask(database, task.id)).toEqual(task);
  });
  it('preserves the original completion week for duplicate completion intents across connections', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-18T18:00:00Z'));
    const task = await createTask(database, {
      title: 'Synthetic shared task',
      scheduledDate: '2026-10-20',
    });
    vi.setSystemTime(new Date('2026-10-18T19:00:00Z'));
    await setTaskCompleted(database, task.id, true);
    const original = await readTask(database, task.id);
    const other = new OrbitDatabase(database.name);
    try {
      vi.setSystemTime(new Date('2026-10-20T10:00:00Z'));
      await Promise.all([
        setTaskCompleted(database, task.id, true),
        setTaskCompleted(other, task.id, true),
      ]);
      const stored = await readTask(database, task.id);
      expect(stored).toEqual(original);
      if (!stored) throw new Error('Missing synthetic task');
      expect(
        completedTasksInWeek([stored], '2026-10-12', 'Europe/Rome'),
      ).toEqual([stored]);
      expect(
        completedTasksInWeek([stored], '2026-10-19', 'Europe/Rome'),
      ).toEqual([]);
      await setTaskCompleted(other, task.id, false);
      await setTaskCompleted(database, task.id, true);
      const recompleted = await readTask(database, task.id);
      expect(recompleted?.completedAt).toBe('2026-10-20T10:00:00.000Z');
      if (!recompleted) throw new Error('Missing recompleted task');
      expect(
        completedTasksInWeek([recompleted], '2026-10-19', 'Europe/Rome'),
      ).toEqual([recompleted]);
    } finally {
      other.close();
    }
  });
  it('reopens cancelled records but preserves timestamps for repeated open intents', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-19T10:00:00Z'));
    const task = await createTask(database, {
      title: 'Synthetic cancelled task',
    });
    await database.tasks.put({ ...task, status: 'cancelled' });
    vi.setSystemTime(new Date('2026-10-19T11:00:00Z'));
    await setTaskCompleted(database, task.id, false);
    const opened = await readTask(database, task.id);
    expect(opened?.status).toBe('open');
    expect(opened?.completedAt).toBeUndefined();
    expect(opened?.updatedAt).toBe('2026-10-19T11:00:00.000Z');
    vi.setSystemTime(new Date('2026-10-19T12:00:00Z'));
    await setTaskCompleted(database, task.id, false);
    expect(await readTask(database, task.id)).toEqual(opened);
  });
  it('reports deletion failure without losing the record, then deletes successfully', async () => {
    const task = await createTask(database, { title: 'Synthetic task' });
    const fail = () => {
      throw new Error('Synthetic deletion failure');
    };
    database.tasks.hook('deleting', fail);
    await expect(deleteTask(database, task.id)).rejects.toThrow(
      'could not be deleted',
    );
    database.tasks.hook('deleting').unsubscribe(fail);
    expect(await readTask(database, task.id)).toEqual(task);
    await deleteTask(database, task.id);
    expect(await readTask(database, task.id)).toBeUndefined();
  });
});
