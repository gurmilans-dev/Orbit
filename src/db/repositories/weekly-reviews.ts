import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { ActionError } from '../../lib/action-errors';
import { addCalendarDays, localDay, startOfWeek } from '../../lib/dates';
import {
  completedTasksInWeek,
  reviewInterval,
} from '../../features/review/review-rules';
import {
  goalSchema,
  projectSchema,
  taskSchema,
  habitSchema,
  habitCompletionSchema,
  mondaySchema,
  weeklyReviewDraftSchema,
  weeklyReviewSchema,
  type WeeklyReview,
  type WeeklyReviewDraft,
} from '../../types/domain';

export async function saveWeeklyReview(
  database: OrbitDatabase,
  input: WeeklyReviewDraft,
  expected?: WeeklyReview | null,
): Promise<WeeklyReview> {
  const draft = weeklyReviewDraftSchema.parse(input);
  if (draft.weekStartDate > startOfWeek(localDay()))
    throw new ActionError(
      'Reviews are for the current week or an earlier week.',
    );
  try {
    return await database.transaction(
      'rw',
      database.weeklyReviews,
      async () => {
        const stored = await database.weeklyReviews
          .where('weekStartDate')
          .equals(draft.weekStartDate)
          .first();
        const current = stored ? weeklyReviewSchema.parse(stored) : undefined;
        if (
          expected !== undefined &&
          (
            ['id', 'updatedAt', 'wins', 'challenges', 'nextFocus'] as const
          ).some((field) => current?.[field] !== expected?.[field])
        )
          throw new ActionError(
            'This week’s notes changed in another tab or restore. Keep your draft, then reopen the reflection to review the latest notes before saving.',
          );
        const now = new Date().toISOString();
        const review = weeklyReviewSchema.parse({
          ...draft,
          id: current?.id ?? crypto.randomUUID(),
          createdAt: current?.createdAt ?? now,
          updatedAt: now,
        });
        await database.weeklyReviews.put(review);
        return review;
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'Your reflection could not be saved. Keep your notes and try again.',
      cause,
    );
  }
}

export async function readWeeklyReviewData(
  database: OrbitDatabase,
  week: string,
  zone: string,
) {
  mondaySchema.parse(week);
  const interval = reviewInterval(week, zone);
  try {
    return await database.transaction(
      'r',
      [
        database.tasks,
        database.habits,
        database.habitCompletions,
        database.goals,
        database.projects,
        database.weeklyReviews,
      ],
      async () => {
        const tasks = (
          await database.tasks
            .where('completedAt')
            .between(interval.start, interval.end, true, false)
            .toArray()
        ).map((item) => taskSchema.parse(item));
        const habits = (await database.habits.toArray()).map((item) =>
          habitSchema.parse(item),
        );
        const completions = (
          await database.habitCompletions
            .where('date')
            .between(week, addCalendarDays(week, 6), true, true)
            .toArray()
        ).map((item) => habitCompletionSchema.parse(item));
        const goals = (await database.goals.toArray()).map((item) =>
          goalSchema.parse(item),
        );
        const projects = (await database.projects.toArray()).map((item) =>
          projectSchema.parse(item),
        );
        const stored = await database.weeklyReviews
          .where('weekStartDate')
          .equals(week)
          .first();
        if (
          completions.some(
            (item) => !habits.some((habit) => habit.id === item.habitId),
          ) ||
          projects.some(
            (item) =>
              item.goalId && !goals.some((goal) => goal.id === item.goalId),
          ) ||
          tasks.some(
            (item) =>
              item.projectId &&
              !projects.some((project) => project.id === item.projectId),
          )
        )
          throw new ActionError(
            'A weekly activity references a missing source.',
          );
        return {
          tasks: completedTasksInWeek(tasks, week, zone),
          habits,
          completions,
          goals,
          projects,
          review: stored ? weeklyReviewSchema.parse(stored) : undefined,
        };
      },
    );
  } catch (cause) {
    throw new PersistenceError(
      'This week could not be loaded. Your activity and notes have not been changed. Try again.',
      cause,
    );
  }
}
export type WeeklyReviewData = Awaited<ReturnType<typeof readWeeklyReviewData>>;
