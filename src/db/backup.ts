import type { OrbitDatabase } from './db';
import { PersistenceError } from './storage-errors';
import {
  MAX_BACKUP_BYTES,
  BackupValidationError,
  validateBackup,
  type OrbitBackup,
} from '../lib/backup-format';

export async function exportBackup(database: OrbitDatabase): Promise<string> {
  const stores = [
    database.goals,
    database.projects,
    database.tasks,
    database.inboxItems,
    database.dailyPlans,
    database.habits,
    database.habitCompletions,
    database.calendarEvents,
    database.rewards,
    database.rewardRedemptions,
    database.weeklyReviews,
  ];
  let backup: OrbitBackup;
  try {
    backup = await database.transaction('r', stores, async () =>
      validateBackup({
        app: 'orbit',
        formatVersion: 7,
        schemaVersion: 8,
        exportedAt: new Date().toISOString(),
        data: {
          goals: await database.goals.toArray(),
          projects: await database.projects.toArray(),
          tasks: await database.tasks.toArray(),
          inboxItems: await database.inboxItems.toArray(),
          dailyPlans: await database.dailyPlans.toArray(),
          habits: await database.habits.toArray(),
          habitCompletions: await database.habitCompletions.toArray(),
          calendarEvents: await database.calendarEvents.toArray(),
          rewards: await database.rewards.toArray(),
          rewardRedemptions: await database.rewardRedemptions.toArray(),
          weeklyReviews: await database.weeklyReviews.toArray(),
        },
      }),
    );
  } catch (cause) {
    if (cause instanceof BackupValidationError) throw cause;
    throw new PersistenceError(
      'The backup could not be prepared. Your local data is unchanged.',
      cause,
    );
  }
  const text = JSON.stringify(backup, null, 2);
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES)
    throw new BackupValidationError(
      'This backup exceeds the current 20 MiB limit. Your local data is unchanged.',
    );
  return text;
}

export async function restoreBackup(
  database: OrbitDatabase,
  input: unknown,
): Promise<void> {
  if (database.accountId)
    throw new BackupValidationError(
      'Account replacement requires connected synchronization and explicit confirmation.',
    );
  // Validate and clone all records/references before any destructive operation.
  const backup = validateBackup(input);
  try {
    await database.transaction(
      'rw',
      [
        database.goals,
        database.projects,
        database.tasks,
        database.inboxItems,
        database.dailyPlans,
        database.habits,
        database.habitCompletions,
        database.calendarEvents,
        database.rewards,
        database.rewardRedemptions,
        database.weeklyReviews,
      ],
      async () => {
        await database.weeklyReviews.clear();
        await database.rewardRedemptions.clear();
        await database.rewards.clear();
        await database.calendarEvents.clear();
        await database.habitCompletions.clear();
        await database.habits.clear();
        await database.dailyPlans.clear();
        await database.tasks.clear();
        await database.projects.clear();
        await database.goals.clear();
        await database.inboxItems.clear();
        await database.goals.bulkAdd(backup.data.goals);
        await database.projects.bulkAdd(backup.data.projects);
        await database.tasks.bulkAdd(backup.data.tasks);
        await database.inboxItems.bulkAdd(backup.data.inboxItems);
        await database.dailyPlans.bulkAdd(backup.data.dailyPlans);
        await database.habits.bulkAdd(backup.data.habits);
        await database.habitCompletions.bulkAdd(backup.data.habitCompletions);
        await database.calendarEvents.bulkAdd(backup.data.calendarEvents);
        await database.rewards.bulkAdd(backup.data.rewards);
        await database.rewardRedemptions.bulkAdd(backup.data.rewardRedemptions);
        await database.weeklyReviews.bulkAdd(backup.data.weeklyReviews);
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'Restore failed. Your previous local data was kept. Please try again.',
      cause,
    );
  }
}
