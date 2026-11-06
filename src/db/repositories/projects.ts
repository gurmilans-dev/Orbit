import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { ActionError } from '../../lib/action-errors';
import { assertNoDependentRewards } from './reward-references';
import { assertWorkTransition } from '../../features/direction/direction-rules';
import {
  projectDraftSchema,
  projectPatchSchema,
  projectSchema,
  taskSchema,
  workStatusSchema,
  type Project,
  type ProjectDraft,
  type ProjectPatch,
} from '../../types/domain';
import { requireGoal } from './goals';

export async function readProject(
  database: OrbitDatabase,
  id: string,
): Promise<Project | undefined> {
  try {
    projectSchema.shape.id.parse(id);
    const stored = await database.projects.get(id);
    return stored === undefined ? undefined : projectSchema.parse(stored);
  } catch (cause) {
    throw new PersistenceError(
      'Project context could not be loaded. Please try again.',
      cause,
    );
  }
}

export async function requireProject(
  database: OrbitDatabase,
  id: string,
): Promise<Project> {
  projectSchema.shape.id.parse(id);
  const stored = await database.projects.get(id);
  if (!stored)
    throw new ActionError(
      'This project no longer exists. Choose another project.',
    );
  return projectSchema.parse(stored);
}

export async function createProject(
  database: OrbitDatabase,
  input: ProjectDraft,
): Promise<Project> {
  const draft = projectDraftSchema.parse(input);
  const now = new Date().toISOString();
  const project = projectSchema.parse({
    ...draft,
    id: crypto.randomUUID(),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.transaction(
      'rw',
      database.projects,
      database.goals,
      async () => {
        if (project.goalId) await requireGoal(database, project.goalId);
        await database.projects.add(project);
      },
    );
    return project;
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The project could not be saved. Keep your draft and try again.',
      cause,
    );
  }
}

export async function updateProject(
  database: OrbitDatabase,
  id: string,
  input: ProjectPatch,
): Promise<void> {
  const patch = projectPatchSchema.parse(input);
  try {
    await database.transaction(
      'rw',
      database.projects,
      database.goals,
      async () => {
        const current = await requireProject(database, id);
        const updated = projectSchema.parse({
          ...current,
          ...patch,
          updatedAt: new Date().toISOString(),
        });
        if (updated.goalId) await requireGoal(database, updated.goalId);
        await database.projects.put(updated);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The project could not be updated. Its previous details are unchanged.',
      cause,
    );
  }
}

export async function setProjectStatus(
  database: OrbitDatabase,
  id: string,
  status: Project['status'],
): Promise<void> {
  workStatusSchema.parse(status);
  try {
    await database.transaction('rw', database.projects, async () => {
      const current = await requireProject(database, id);
      assertWorkTransition(current.status, status);
      if (current.status !== status)
        await database.projects.put({
          ...current,
          status,
          updatedAt: new Date().toISOString(),
        });
    });
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The project status could not be saved. Please try again.',
      cause,
    );
  }
}

export async function deleteProject(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.projects,
      database.tasks,
      database.rewards,
      async () => {
        await requireProject(database, id);
        await assertNoDependentRewards(database, id, 'project_completed');
        const tasks = await database.tasks
          .where('projectId')
          .equals(id)
          .toArray();
        for (const task of tasks)
          await database.tasks.put(
            taskSchema.parse({
              ...taskSchema.parse(task),
              projectId: undefined,
              updatedAt: new Date().toISOString(),
            }),
          );
        await database.projects.delete(id);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The project could not be deleted. The project and its task associations are unchanged.',
      cause,
    );
  }
}
