import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { ActionError } from '../../lib/action-errors';
import { assertNoDependentRewards } from './reward-references';
import { assertWorkTransition } from '../../features/direction/direction-rules';
import {
  goalDraftSchema,
  goalPatchSchema,
  goalSchema,
  projectSchema,
  workStatusSchema,
  type Goal,
  type GoalDraft,
  type GoalPatch,
} from '../../types/domain';

export async function requireGoal(
  database: OrbitDatabase,
  id: string,
): Promise<Goal> {
  goalSchema.shape.id.parse(id);
  const stored = await database.goals.get(id);
  if (!stored)
    throw new ActionError('This goal no longer exists. Choose another goal.');
  return goalSchema.parse(stored);
}

export async function createGoal(
  database: OrbitDatabase,
  input: GoalDraft,
): Promise<Goal> {
  const draft = goalDraftSchema.parse(input);
  const now = new Date().toISOString();
  const goal = goalSchema.parse({
    ...draft,
    id: crypto.randomUUID(),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.goals.add(goal);
    return goal;
  } catch (cause) {
    throw new PersistenceError(
      'The goal could not be saved. Keep your draft and try again.',
      cause,
    );
  }
}

export async function updateGoal(
  database: OrbitDatabase,
  id: string,
  input: GoalPatch,
): Promise<void> {
  const patch = goalPatchSchema.parse(input);
  try {
    await database.transaction('rw', database.goals, async () => {
      const current = await requireGoal(database, id);
      await database.goals.put(
        goalSchema.parse({
          ...current,
          ...patch,
          updatedAt: new Date().toISOString(),
        }),
      );
    });
  } catch (cause) {
    throw new PersistenceError(
      'The goal could not be updated. Its previous details are unchanged.',
      cause,
    );
  }
}

export async function setGoalStatus(
  database: OrbitDatabase,
  id: string,
  status: Goal['status'],
): Promise<void> {
  workStatusSchema.parse(status);
  try {
    await database.transaction('rw', database.goals, async () => {
      const current = await requireGoal(database, id);
      assertWorkTransition(current.status, status);
      if (current.status !== status)
        await database.goals.put({
          ...current,
          status,
          updatedAt: new Date().toISOString(),
        });
    });
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The goal status could not be saved. Please try again.',
      cause,
    );
  }
}

export async function deleteGoal(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.goals,
      database.projects,
      database.rewards,
      async () => {
        await requireGoal(database, id);
        await assertNoDependentRewards(database, id, 'goal_achieved');
        const projects = await database.projects
          .where('goalId')
          .equals(id)
          .toArray();
        for (const project of projects)
          await database.projects.put(
            projectSchema.parse({
              ...projectSchema.parse(project),
              goalId: undefined,
              updatedAt: new Date().toISOString(),
            }),
          );
        await database.goals.delete(id);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The goal could not be deleted. The goal and its project associations are unchanged.',
      cause,
    );
  }
}
