import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { ActionError } from '../../lib/action-errors';
import { assertNoDependentRewards } from './reward-references';
import { localDay } from '../../lib/dates';
import {
  calendarDateSchema,
  habitDraftSchema,
  habitPatchSchema,
  habitSchema,
  habitCompletionSchema,
  type HabitDraft,
  type HabitPatch,
  type Habit,
  type HabitCompletion,
} from '../../types/domain';

async function requireHabit(
  database: OrbitDatabase,
  id: string,
): Promise<Habit> {
  const stored = await database.habits.get(id);
  if (!stored)
    throw new ActionError(
      'This habit no longer exists. Reload the list to continue.',
    );
  return habitSchema.parse(stored);
}

export async function createHabit(
  database: OrbitDatabase,
  input: HabitDraft,
): Promise<Habit> {
  const draft = habitDraftSchema.parse(input);
  const now = new Date().toISOString();
  const habit = habitSchema.parse({
    ...draft,
    id: crypto.randomUUID(),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.habits.add(habit);
    return habit;
  } catch (cause) {
    throw new PersistenceError(
      'The habit could not be saved. Keep your draft and try again.',
      cause,
    );
  }
}

export async function updateHabit(
  database: OrbitDatabase,
  id: string,
  input: HabitPatch,
): Promise<void> {
  const patch = habitPatchSchema.parse(input);
  try {
    await database.transaction('rw', database.habits, async () => {
      const habit = await requireHabit(database, id);
      await database.habits.put(
        habitSchema.parse({
          ...habit,
          ...patch,
          updatedAt: new Date().toISOString(),
        }),
      );
    });
  } catch (cause) {
    throw new PersistenceError(
      'The habit could not be updated. Its previous details and history are unchanged.',
      cause,
    );
  }
}

export async function setHabitArchived(
  database: OrbitDatabase,
  id: string,
  archived: boolean,
): Promise<void> {
  try {
    await database.transaction('rw', database.habits, async () => {
      const habit = await requireHabit(database, id);
      const status = archived ? 'archived' : 'active';
      if (habit.status === status) return;
      const now = new Date().toISOString();
      await database.habits.put(
        habitSchema.parse({
          ...habit,
          status,
          archivedAt: archived ? now : undefined,
          updatedAt: now,
        }),
      );
    });
  } catch (cause) {
    throw new PersistenceError(
      'The habit could not be updated. Its history is unchanged.',
      cause,
    );
  }
}

export async function deleteHabit(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.habits,
      database.habitCompletions,
      database.rewards,
      async () => {
        await requireHabit(database, id);
        await assertNoDependentRewards(database, id, 'habit_weekly');
        await database.habitCompletions.where('habitId').equals(id).delete();
        await database.habits.delete(id);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The habit could not be deleted. Its details and history were kept.',
      cause,
    );
  }
}

/** Idempotent intent, serialized with archive/delete and protected by a unique compound index. */
export async function setHabitCompleted(
  database: OrbitDatabase,
  habitId: string,
  date: string,
  completed: boolean,
): Promise<void> {
  calendarDateSchema.parse(date);
  if (completed && date > localDay())
    throw new ActionError('Future dates cannot be marked completed.');
  try {
    await database.transaction(
      'rw',
      database.habits,
      database.habitCompletions,
      async () => {
        const habit = await requireHabit(database, habitId);
        if (habit.status !== 'active')
          throw new ActionError(
            'Restore this habit before changing its history.',
          );
        const existing = await database.habitCompletions
          .where('[habitId+date]')
          .equals([habitId, date])
          .first();
        if (completed && !existing)
          await database.habitCompletions.add(
            habitCompletionSchema.parse({
              id: crypto.randomUUID(),
              habitId,
              date,
              completedAt: new Date().toISOString(),
            }),
          );
        if (!completed && existing)
          await database.habitCompletions.delete(existing.id);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The completion could not be saved. Its previous state is unchanged. Please try again.',
      cause,
    );
  }
}

export async function readHabitData(
  database: OrbitDatabase,
): Promise<{ habits: Habit[]; completions: HabitCompletion[] }> {
  try {
    return await database.transaction(
      'r',
      database.habits,
      database.habitCompletions,
      async () => {
        const habits = (await database.habits.toArray()).map((item) =>
          habitSchema.parse(item),
        );
        const completions = (await database.habitCompletions.toArray()).map(
          (item) => habitCompletionSchema.parse(item),
        );
        const ids = new Set(habits.map((habit) => habit.id));
        if (completions.some((completion) => !ids.has(completion.habitId)))
          throw new ActionError('A completion references a missing habit.');
        habits.sort(
          (a, b) =>
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
        );
        return { habits, completions };
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'Your habits could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}
