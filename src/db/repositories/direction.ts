import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { goalSchema, projectSchema, taskSchema } from '../../types/domain';

export async function readDirectionData(database: OrbitDatabase) {
  try {
    return await database.transaction(
      'r',
      database.goals,
      database.projects,
      async () => {
        const goals = (await database.goals.toArray()).map((item) =>
          goalSchema.parse(item),
        );
        const projects = (await database.projects.toArray()).map((item) =>
          projectSchema.parse(item),
        );
        const ids = new Set(goals.map((item) => item.id));
        if (projects.some((item) => item.goalId && !ids.has(item.goalId)))
          throw new Error('Missing goal');
        return { goals, projects };
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'Goals and projects could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}

export async function readWorkData(database: OrbitDatabase) {
  try {
    return await database.transaction(
      'r',
      database.goals,
      database.projects,
      database.tasks,
      async () => {
        const direction = await readDirectionData(database);
        const tasks = (await database.tasks.toArray()).map((item) =>
          taskSchema.parse(item),
        );
        const ids = new Set(direction.projects.map((item) => item.id));
        if (tasks.some((item) => item.projectId && !ids.has(item.projectId)))
          throw new Error('Missing project');
        return { ...direction, tasks };
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'Goals, projects and tasks could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}
