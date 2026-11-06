import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import {
  taskDraftSchema,
  taskSchema,
  type Task,
  type TaskDraft,
  taskPatchSchema,
  type TaskPatch,
} from '../../types/domain';
import { ActionError } from '../../lib/action-errors';
import { removeTaskPriorities } from './daily-plans';
import { requireProject } from './projects';

/** Task writes resolve only after their transaction commits. */
export async function createTask(
  database: OrbitDatabase,
  input: TaskDraft,
): Promise<Task> {
  const draft = taskDraftSchema.parse(input);
  const now = new Date().toISOString();
  const task = taskSchema.parse({
    ...draft,
    id: crypto.randomUUID(),
    status: 'open',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.transaction(
      'rw',
      database.tasks,
      database.projects,
      async () => {
        if (task.projectId) await requireProject(database, task.projectId);
        await database.tasks.add(task);
      },
    );
    return task;
  } catch (cause) {
    throw new PersistenceError(
      'The task could not be saved. Existing records have not been replaced.',
      cause,
    );
  }
}

export async function readTask(
  database: OrbitDatabase,
  id: string,
): Promise<Task | undefined> {
  try {
    const value: unknown = await database.tasks.get(id);
    return value === undefined ? undefined : taskSchema.parse(value);
  } catch (cause) {
    throw new PersistenceError(
      'The task could not be read. Its stored record has not been changed.',
      cause,
    );
  }
}

export async function requireTask(
  database: OrbitDatabase,
  id: string,
): Promise<Task> {
  const task = await readTask(database, id);
  if (!task)
    throw new ActionError(
      'This task no longer exists. Reload the list to continue.',
    );
  return task;
}

export async function updateTask(
  database: OrbitDatabase,
  id: string,
  input: TaskPatch,
): Promise<void> {
  const patch = taskPatchSchema.parse(input);
  try {
    await database.transaction(
      'rw',
      database.tasks,
      database.projects,
      database.dailyPlans,
      async () => {
        const task = await requireTask(database, id);
        const updated = taskSchema.parse({
          ...task,
          ...patch,
          updatedAt: new Date().toISOString(),
        });
        if (updated.projectId)
          await requireProject(database, updated.projectId);
        if (updated.scheduledDate !== task.scheduledDate)
          await removeTaskPriorities(database, id);
        await database.tasks.put(updated);
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'The task could not be updated. Your previous record is unchanged.',
      cause,
    );
  }
}

export async function setTaskCompleted(
  database: OrbitDatabase,
  id: string,
  completed: boolean,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.tasks,
      database.dailyPlans,
      async () => {
        const task = await requireTask(database, id);
        // A stale client can repeat a satisfied intent; preserve the original completion week.
        if (task.status === (completed ? 'completed' : 'open')) return;
        const now = new Date().toISOString();
        const updated = taskSchema.parse({
          ...task,
          status: completed ? 'completed' : 'open',
          completedAt: completed ? now : undefined,
          updatedAt: now,
        });
        await database.tasks.put(updated);
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'The task status could not be saved. Please try again.',
      cause,
    );
  }
}

export async function deleteTask(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.tasks,
      database.dailyPlans,
      async () => {
        await requireTask(database, id);
        await removeTaskPriorities(database, id);
        await database.tasks.delete(id);
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'The task could not be deleted. Please try again.',
      cause,
    );
  }
}

/** A favourite is a task property, independent of scheduling and completion. */
export async function setTaskFavorite(
  database: OrbitDatabase,
  id: string,
  favorite: boolean,
): Promise<void> {
  try {
    await database.transaction('rw', database.tasks, async () => {
      const task = await requireTask(database, id);
      if (Boolean(task.favorite) === favorite) return;
      await database.tasks.put(
        taskSchema.parse({
          ...task,
          favorite,
          updatedAt: new Date().toISOString(),
        }),
      );
    });
  } catch (cause) {
    throw new PersistenceError(
      'The favourite could not be saved. Please try again.',
      cause,
    );
  }
}
