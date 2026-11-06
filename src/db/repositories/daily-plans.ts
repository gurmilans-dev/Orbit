import {
  calendarDateSchema,
  dailyPlanSchema,
  taskSchema,
  type DailyPlan,
  type Task,
} from '../../types/domain';
import { ActionError } from '../../lib/action-errors';
import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';

export function assertDailyPlanRelationships(
  plans: DailyPlan[],
  tasks: Task[],
): void {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  for (const plan of plans)
    for (const id of plan.taskIds) {
      const task = byId.get(id);
      if (
        !task ||
        task.scheduledDate !== plan.date ||
        task.status === 'cancelled'
      )
        throw new ActionError(
          'A daily priority must reference an existing activity scheduled for that date.',
        );
    }
}

export async function readPlanningData(
  database: OrbitDatabase,
): Promise<{ tasks: Task[]; plans: DailyPlan[] }> {
  try {
    return await database.transaction(
      'r',
      database.tasks,
      database.dailyPlans,
      async () => {
        const tasks = (await database.tasks.toArray()).map((value) =>
          taskSchema.parse(value),
        );
        const plans = (await database.dailyPlans.toArray()).map((value) =>
          dailyPlanSchema.parse(value),
        );
        assertDailyPlanRelationships(plans, tasks);
        return { tasks, plans };
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'Your daily plan could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}

export async function setDailyPriority(
  database: OrbitDatabase,
  date: string,
  taskId: string,
  selected: boolean,
): Promise<void> {
  calendarDateSchema.parse(date);
  try {
    await database.transaction(
      'rw',
      database.tasks,
      database.dailyPlans,
      async () => {
        const stored = await database.dailyPlans.get(date);
        const plan = stored
          ? dailyPlanSchema.parse(stored)
          : { date, taskIds: [], updatedAt: new Date().toISOString() };
        if (selected === plan.taskIds.includes(taskId)) return;
        if (selected) {
          const storedTask = await database.tasks.get(taskId);
          const task = storedTask ? taskSchema.parse(storedTask) : undefined;
          if (!task || task.scheduledDate !== date || task.status !== 'open')
            throw new ActionError(
              'Choose an open task scheduled for this day.',
            );
          if (plan.taskIds.length >= 3)
            throw new ActionError(
              'This day already has three priorities. Remove one before adding another.',
            );
        }
        const taskIds = selected
          ? [...plan.taskIds, taskId]
          : plan.taskIds.filter((id) => id !== taskId);
        if (taskIds.length)
          await database.dailyPlans.put(
            dailyPlanSchema.parse({
              ...plan,
              taskIds,
              updatedAt: new Date().toISOString(),
            }),
          );
        else await database.dailyPlans.delete(date);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The daily priority could not be saved. Please try again.',
      cause,
    );
  }
}

/** Called inside the task mutation's transaction, which must include dailyPlans. */
export async function removeTaskPriorities(
  database: OrbitDatabase,
  taskId: string,
): Promise<void> {
  const affected = await database.dailyPlans
    .where('taskIds')
    .equals(taskId)
    .toArray();
  for (const stored of affected) {
    const plan = dailyPlanSchema.parse(stored);
    const taskIds = plan.taskIds.filter((id) => id !== taskId);
    if (taskIds.length)
      await database.dailyPlans.put({
        ...plan,
        taskIds,
        updatedAt: new Date().toISOString(),
      });
    else await database.dailyPlans.delete(plan.date);
  }
}
