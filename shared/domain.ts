import { z } from 'zod';
import { appointmentExtras } from './appointments';
import {
  isCalendarDate,
  isoWeekday,
  isIanaTimeZone,
  isUtcInstant,
} from './calendar';

export const calendarDateSchema = z
  .string()
  .refine(isCalendarDate, 'Use a valid date in YYYY-MM-DD format');
const idSchema = z.uuid();
const instantSchema = z.iso.datetime({ precision: 3 });
const titleSchema = z.string().trim().min(1, 'Enter a title').max(200);
const descriptionSchema = z.string().max(10_000).optional();
const base = {
  id: idSchema,
  createdAt: instantSchema,
  updatedAt: instantSchema,
};
export const workStatusSchema = z.enum([
  'active',
  'paused',
  'completed',
  'archived',
]);

export const goalDraftSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  horizon: z.enum(['short-term', 'long-term']).optional(),
  targetDate: calendarDateSchema.optional(),
});
export const goalPatchSchema = goalDraftSchema.partial();
export const goalSchema = goalDraftSchema.extend({
  ...base,
  status: workStatusSchema,
});

export const projectDraftSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  goalId: idSchema.optional(),
});
export const projectPatchSchema = projectDraftSchema.partial();
export const projectSchema = projectDraftSchema.extend({
  ...base,
  status: workStatusSchema,
});
export type GoalDraft = z.infer<typeof goalDraftSchema>;
export type GoalPatch = z.infer<typeof goalPatchSchema>;
export type ProjectDraft = z.infer<typeof projectDraftSchema>;
export type ProjectPatch = z.infer<typeof projectPatchSchema>;

export const taskDraftSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  projectId: idSchema.optional(),
  scheduledDate: calendarDateSchema.optional(),
  dueDate: calendarDateSchema.optional(),
  priority: z.enum(['none', 'low', 'medium', 'high']).default('none'),
});

export const taskPatchSchema = taskDraftSchema.partial().extend({
  priority: z.enum(['none', 'low', 'medium', 'high']).optional(),
  favorite: z.boolean().optional(),
});

export const taskSchema = taskDraftSchema
  .extend({
    ...base,
    status: z.enum(['open', 'completed', 'cancelled']),
    completedAt: instantSchema.optional(),
    favorite: z.boolean().optional(),
  })
  .refine(
    (task) =>
      (task.status === 'completed') === (task.completedAt !== undefined),
    {
      message: 'Only completed tasks must have a completion timestamp',
      path: ['completedAt'],
    },
  );

export const inboxItemSchema = z.object({
  ...base,
  content: z.string().trim().min(1, 'Enter something to capture').max(10_000),
  status: z.enum(['unprocessed', 'processed', 'archived']),
});

export const dailyPlanSchema = z.object({
  date: calendarDateSchema,
  taskIds: z
    .array(idSchema)
    .max(3)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Daily priorities must be unique',
    ),
  updatedAt: instantSchema,
});

export type Goal = z.infer<typeof goalSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskDraft = z.input<typeof taskDraftSchema>;
export type TaskPatch = z.input<typeof taskPatchSchema>;
export type InboxItem = z.infer<typeof inboxItemSchema>;
export type DailyPlan = z.infer<typeof dailyPlanSchema>;

export const isoWeekdaySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);
export const habitScheduleSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('daily') }),
  z.strictObject({
    kind: z.literal('specific_weekdays'),
    days: z
      .array(isoWeekdaySchema)
      .min(1, 'Choose at least one weekday')
      .refine(
        (days) => new Set(days).size === days.length,
        'Choose each weekday once',
      ),
  }),
  z.strictObject({
    kind: z.literal('weekly_target'),
    target: z
      .number()
      .int()
      .min(1, 'Choose a target from 1 to 7')
      .max(7, 'Choose a target from 1 to 7'),
  }),
]);
export const habitDraftSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  schedule: habitScheduleSchema,
});
export const habitPatchSchema = habitDraftSchema.partial();
export const habitSchema = habitDraftSchema
  .extend({
    ...base,
    status: z.enum(['active', 'archived']),
    archivedAt: instantSchema.optional(),
  })
  .refine(
    (habit) =>
      (habit.status === 'archived') === (habit.archivedAt !== undefined),
    {
      message: 'Only archived habits must have an archive timestamp',
      path: ['archivedAt'],
    },
  );
export const habitCompletionSchema = z.object({
  id: idSchema,
  habitId: idSchema,
  date: calendarDateSchema,
  completedAt: instantSchema,
});
export type IsoWeekday = z.infer<typeof isoWeekdaySchema>;
export type HabitSchedule = z.infer<typeof habitScheduleSchema>;
export type HabitDraft = z.infer<typeof habitDraftSchema>;
export type HabitPatch = z.infer<typeof habitPatchSchema>;
export type Habit = z.infer<typeof habitSchema>;
export type HabitCompletion = z.infer<typeof habitCompletionSchema>;

export const eventInstantSchema = instantSchema.refine(
  isUtcInstant,
  'Use a canonical UTC timestamp within years 1–9999',
);
const calendarEventFields = {
  ...appointmentExtras,
  title: titleSchema,
  description: descriptionSchema,
  startsAt: eventInstantSchema,
  endsAt: eventInstantSchema,
  timeZone: z.string().refine(isIanaTimeZone, 'Choose a valid IANA timezone'),
};
const positiveEventDuration = (event: { startsAt: string; endsAt: string }) =>
  Date.parse(event.endsAt) > Date.parse(event.startsAt);
export const calendarEventDraftSchema = z
  .object(calendarEventFields)
  .refine(positiveEventDuration, {
    message: 'The end must be later than the start.',
    path: ['endsAt'],
  });
export const calendarEventPatchSchema = z.object(calendarEventFields).partial();
export const calendarEventSchema = z
  .object({ ...calendarEventFields, ...base })
  .refine(positiveEventDuration, {
    message: 'The end must be later than the start.',
    path: ['endsAt'],
  });
export type CalendarEvent = z.infer<typeof calendarEventSchema>;
export type CalendarEventDraft = z.infer<typeof calendarEventDraftSchema>;
export type CalendarEventPatch = z.infer<typeof calendarEventPatchSchema>;

export const mondaySchema = calendarDateSchema.refine(
  (date) => !isCalendarDate(date) || isoWeekday(date) === 1,
  'Choose the Monday that starts the week',
);
export const rewardConditionSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('habit_weekly'),
    sourceId: idSchema,
    target: z.number().int().min(1).max(7),
  }),
  z.strictObject({ kind: z.literal('goal_achieved'), sourceId: idSchema }),
  z.strictObject({ kind: z.literal('project_completed'), sourceId: idSchema }),
]);
export const rewardDraftSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  condition: rewardConditionSchema,
});
export const rewardPatchSchema = rewardDraftSchema.partial();
const validatedBase = {
  id: idSchema,
  createdAt: eventInstantSchema,
  updatedAt: eventInstantSchema,
};
export const rewardSchema = rewardDraftSchema.extend({
  ...validatedBase,
  status: z.enum(['active', 'archived']),
});
export const rewardRedemptionSchema = z
  .object({
    id: idSchema,
    rewardId: idSchema,
    period: z.union([z.literal('once'), mondaySchema]),
    redeemedAt: eventInstantSchema,
    rewardTitle: titleSchema,
    sourceTitle: titleSchema,
    // A historical snapshot, not a live foreign key. Editing never rewrites history.
    condition: rewardConditionSchema,
  })
  .refine(
    (item) =>
      (item.condition.kind === 'habit_weekly') === (item.period !== 'once'),
    {
      message:
        'Weekly redemptions need a Monday; one-time redemptions use once',
      path: ['period'],
    },
  );
export const weeklyReviewDraftSchema = z.object({
  weekStartDate: mondaySchema,
  wins: descriptionSchema,
  challenges: descriptionSchema,
  nextFocus: descriptionSchema,
});
export const weeklyReviewSchema = weeklyReviewDraftSchema.extend(validatedBase);
export type RewardCondition = z.infer<typeof rewardConditionSchema>;
export type RewardDraft = z.infer<typeof rewardDraftSchema>;
export type RewardPatch = z.infer<typeof rewardPatchSchema>;
export type Reward = z.infer<typeof rewardSchema>;
export type RewardRedemption = z.infer<typeof rewardRedemptionSchema>;
export type WeeklyReviewDraft = z.infer<typeof weeklyReviewDraftSchema>;
export type WeeklyReview = z.infer<typeof weeklyReviewSchema>;
