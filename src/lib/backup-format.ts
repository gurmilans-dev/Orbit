import { z } from 'zod';
import {
  dailyPlanSchema,
  goalSchema,
  inboxItemSchema,
  projectSchema,
  taskSchema,
  habitSchema,
  habitCompletionSchema,
  calendarEventSchema,
  rewardSchema,
  rewardRedemptionSchema,
  weeklyReviewSchema,
  calendarDateSchema,
} from '../types/domain';
import { localDay } from './dates';
import { ActionError } from './action-errors';
import { assertDailyPlanRelationships } from '../db/repositories/daily-plans';

export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;
export class BackupValidationError extends ActionError {}

const commonData = {
  goals: z.array(goalSchema.strict()),
  projects: z.array(projectSchema.strict()),
  tasks: z
    .array(taskSchema.strict())
    .refine(
      (tasks) => tasks.every((task) => task.favorite === undefined),
      'Task favourites require backup format 6.',
    ),
  inboxItems: z.array(inboxItemSchema.strict()),
  dailyPlans: z.array(dailyPlanSchema.strict()),
};
const metadata = {
  app: z.literal('orbit'),
  exportedAt: z.iso.datetime({ precision: 3 }),
};
const legacyBackupSchema = z.strictObject({
  ...metadata,
  formatVersion: z.literal(1),
  schemaVersion: z.literal(2),
  data: z.strictObject(commonData),
});
const phase3BackupSchema = z.strictObject({
  ...metadata,
  formatVersion: z.literal(2),
  schemaVersion: z.literal(3),
  data: z.strictObject({
    ...commonData,
    habits: z.array(habitSchema.strict()),
    habitCompletions: z.array(habitCompletionSchema.strict()),
  }),
});
const eventsWithoutLocation = z
  .array(calendarEventSchema.strict())
  .refine(
    (events) => events.every((event) => event.location === undefined),
    'Appointment locations require backup format 8.',
  );
const phase4BackupSchema = z.strictObject({
  ...metadata,
  formatVersion: z.literal(3),
  schemaVersion: z.literal(4),
  data: phase3BackupSchema.shape.data.extend({
    calendarEvents: eventsWithoutLocation.refine(
      (events) =>
        events.every(
          (event) =>
            event.meetingUrl === undefined &&
            event.links === undefined &&
            event.contacts === undefined &&
            event.reminders === undefined,
        ),
      'Appointment extras require backup format 7.',
    ),
  }),
});
const phase6BackupSchema = z.strictObject({
  ...metadata,
  formatVersion: z.literal(4),
  schemaVersion: z.literal(5),
  data: phase4BackupSchema.shape.data.extend({
    rewards: z.array(rewardSchema.strict()),
    rewardRedemptions: z.array(rewardRedemptionSchema.strict()),
    weeklyReviews: z.array(weeklyReviewSchema.strict()),
  }),
});
const phase7BackupSchema = phase6BackupSchema.extend({
  formatVersion: z.literal(5),
  schemaVersion: z.literal(6),
});
const favoritesBackupSchema = phase7BackupSchema.extend({
  formatVersion: z.literal(6),
  schemaVersion: z.literal(7),
  data: phase7BackupSchema.shape.data.extend({
    tasks: z.array(taskSchema.strict()),
  }),
});
const extrasBackupSchema = favoritesBackupSchema.extend({
  formatVersion: z.literal(7),
  schemaVersion: z.literal(8),
  data: favoritesBackupSchema.shape.data.extend({
    calendarEvents: eventsWithoutLocation,
  }),
});
const currentBackupSchema = extrasBackupSchema.extend({
  formatVersion: z.literal(8),
  schemaVersion: z.literal(9),
  data: extrasBackupSchema.shape.data.extend({
    calendarEvents: z.array(calendarEventSchema.strict()),
  }),
});
const backupSchema = z
  .discriminatedUnion('formatVersion', [
    legacyBackupSchema,
    phase3BackupSchema,
    phase4BackupSchema,
    phase6BackupSchema,
    phase7BackupSchema,
    favoritesBackupSchema,
    extrasBackupSchema,
    currentBackupSchema,
  ])
  .transform((backup) => ({
    ...backup,
    formatVersion: 8 as const,
    schemaVersion: 9 as const,
    data: {
      ...backup.data,
      habits: backup.formatVersion === 1 ? [] : backup.data.habits,
      habitCompletions:
        backup.formatVersion === 1 ? [] : backup.data.habitCompletions,
      calendarEvents:
        backup.formatVersion >= 3 && 'calendarEvents' in backup.data
          ? backup.data.calendarEvents
          : [],
      rewards:
        backup.formatVersion >= 4 && 'rewards' in backup.data
          ? backup.data.rewards
          : [],
      rewardRedemptions:
        backup.formatVersion >= 4 && 'rewardRedemptions' in backup.data
          ? backup.data.rewardRedemptions
          : [],
      weeklyReviews:
        backup.formatVersion >= 4 && 'weeklyReviews' in backup.data
          ? backup.data.weeklyReviews
          : [],
    },
  }))
  .superRefine((backup, context) => {
    const {
      goals,
      projects,
      tasks,
      inboxItems,
      dailyPlans,
      habits,
      habitCompletions,
      calendarEvents,
      rewards,
      rewardRedemptions,
      weeklyReviews,
    } = backup.data;
    for (const [name, ids] of [
      ['goals', goals.map((item) => item.id)],
      ['projects', projects.map((item) => item.id)],
      ['tasks', tasks.map((item) => item.id)],
      ['inboxItems', inboxItems.map((item) => item.id)],
      ['dailyPlans', dailyPlans.map((item) => item.date)],
      ['habits', habits.map((item) => item.id)],
      ['habitCompletions', habitCompletions.map((item) => item.id)],
      ['calendarEvents', calendarEvents.map((item) => item.id)],
      ['rewards', rewards.map((item) => item.id)],
      ['rewardRedemptions', rewardRedemptions.map((item) => item.id)],
      ['weeklyReviews', weeklyReviews.map((item) => item.id)],
    ] as const) {
      if (new Set(ids).size !== ids.length)
        context.addIssue({
          code: 'custom',
          message: `Duplicate identifiers in ${name}.`,
          path: ['data', name],
        });
    }
    const habitIds = new Set(habits.map((item) => item.id));
    const habitDates = new Set<string>();
    for (const completion of habitCompletions) {
      const key = `${completion.habitId}:${completion.date}`;
      if (!habitIds.has(completion.habitId) || habitDates.has(key))
        context.addIssue({
          code: 'custom',
          message:
            'Completions must reference an existing habit and use unique habit/date pairs.',
          path: ['data', 'habitCompletions'],
        });
      habitDates.add(key);
    }
    const goalIds = new Set(goals.map((item) => item.id));
    const projectIds = new Set(projects.map((item) => item.id));
    const rewardIds = new Set(rewards.map((item) => item.id));
    for (const reward of rewards) {
      const ids =
        reward.condition.kind === 'habit_weekly'
          ? habitIds
          : reward.condition.kind === 'goal_achieved'
            ? goalIds
            : projectIds;
      if (!ids.has(reward.condition.sourceId))
        context.addIssue({
          code: 'custom',
          message: 'A reward references a missing source.',
          path: ['data', 'rewards'],
        });
    }
    const periods = new Set<string>();
    for (const item of rewardRedemptions) {
      const key = `${item.rewardId}:${item.period}`;
      if (!rewardIds.has(item.rewardId) || periods.has(key))
        context.addIssue({
          code: 'custom',
          message:
            'Redemptions need an existing reward and a unique reward/period pair.',
          path: ['data', 'rewardRedemptions'],
        });
      periods.add(key);
    }
    if (
      new Set(weeklyReviews.map((item) => item.weekStartDate)).size !==
      weeklyReviews.length
    )
      context.addIssue({
        code: 'custom',
        message: 'Only one reflection is allowed for each Monday-based week.',
        path: ['data', 'weeklyReviews'],
      });
    for (const project of projects)
      if (project.goalId && !goalIds.has(project.goalId))
        context.addIssue({
          code: 'custom',
          message: 'A project references a missing goal.',
          path: ['data', 'projects'],
        });
    for (const task of tasks)
      if (task.projectId && !projectIds.has(task.projectId))
        context.addIssue({
          code: 'custom',
          message: 'A task references a missing project.',
          path: ['data', 'tasks'],
        });
    try {
      assertDailyPlanRelationships(dailyPlans, tasks);
    } catch {
      context.addIssue({
        code: 'custom',
        message:
          'Daily priorities must reference existing tasks scheduled for the matching date.',
        path: ['data', 'dailyPlans'],
      });
    }
  });

export type OrbitBackup = z.infer<typeof backupSchema>;

export function validateBackup(
  input: unknown,
  today = localDay(),
): OrbitBackup {
  calendarDateSchema.parse(today);
  const result = backupSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new BackupValidationError(
      `Invalid Orbit backup${issue?.path.length ? ` at ${issue.path.join('.')}` : ''}: ${issue?.message ?? 'Unsupported structure'}. No local data was changed.`,
    );
  }
  if (result.data.data.habitCompletions.some((item) => item.date > today))
    throw new BackupValidationError(
      'Invalid Orbit backup at data.habitCompletions: Completions cannot be in the future. No local data was changed.',
    );
  return result.data;
}

export function parseBackupText(text: string): OrbitBackup {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES)
    throw new BackupValidationError(
      'Backup files must be 20 MiB or smaller. No local data was changed.',
    );
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    throw new BackupValidationError(
      'This file is not valid JSON. Choose an Orbit backup file. No local data was changed.',
    );
  }
  return validateBackup(input);
}
