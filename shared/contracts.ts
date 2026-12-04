import { z } from 'zod';
import * as domain from './domain';
import { isIanaTimeZone, isCalendarDate } from './calendar';
import { same } from './equality';

export const syncProtocol = 2 as const;
export function apiPath(path: string): string {
  return path.startsWith('sync/')
    ? '/api/v1/sync/v2/' + path.slice(5)
    : '/api/v1/' + path;
}

export const collections = [
  'goals',
  'projects',
  'tasks',
  'inboxItems',
  'dailyPlans',
  'habits',
  'habitCompletions',
  'calendarEvents',
  'rewards',
  'rewardRedemptions',
  'weeklyReviews',
] as const;
export const collectionSchema = z.enum(collections);
export type Collection = z.infer<typeof collectionSchema>;
export const recordSchemas = {
  goals: domain.goalSchema.strict(),
  projects: domain.projectSchema.strict(),
  tasks: domain.taskSchema.strict(),
  inboxItems: domain.inboxItemSchema.strict(),
  dailyPlans: domain.dailyPlanSchema.strict(),
  habits: domain.habitSchema.strict(),
  habitCompletions: domain.habitCompletionSchema.strict(),
  calendarEvents: domain.calendarEventSchema.strict(),
  rewards: domain.rewardSchema.strict(),
  rewardRedemptions: domain.rewardRedemptionSchema.strict(),
  weeklyReviews: domain.weeklyReviewSchema.strict(),
};
export type DomainRecord = z.infer<(typeof recordSchemas)[Collection]>;
export const snapshotSchema = z.strictObject({
  goals: z.array(recordSchemas.goals),
  projects: z.array(recordSchemas.projects),
  tasks: z.array(recordSchemas.tasks),
  inboxItems: z.array(recordSchemas.inboxItems),
  dailyPlans: z.array(recordSchemas.dailyPlans),
  habits: z.array(recordSchemas.habits),
  habitCompletions: z.array(recordSchemas.habitCompletions),
  calendarEvents: z.array(recordSchemas.calendarEvents),
  rewards: z.array(recordSchemas.rewards),
  rewardRedemptions: z.array(recordSchemas.rewardRedemptions),
  weeklyReviews: z.array(recordSchemas.weeklyReviews),
});
export type Snapshot = z.infer<typeof snapshotSchema>;
export function emptySnapshot(): Snapshot {
  return snapshotSchema.parse(
    Object.fromEntries(collections.map((c) => [c, []])),
  );
}
export function recordKey(
  collection: Collection,
  record: DomainRecord,
): string {
  if (collection === 'dailyPlans' && 'date' in record) return record.date;
  if ('id' in record) return record.id;
  throw new Error('Invalid record key');
}
export function parseRecord(
  collection: Collection,
  key: string,
  input: unknown,
): DomainRecord {
  const record = recordSchemas[collection].parse(input);
  if (recordKey(collection, record) !== key)
    throw new Error('Record identity cannot change');
  return record;
}
const revisionSchema = z.string().regex(/^(0|[1-9]\d{0,19})$/);
export const accountSchema = z.strictObject({
  id: z.uuid(),
  email: z.email(),
  verified: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;
export const sessionSchema = z.strictObject({
  account: accountSchema.nullable(),
  csrf: z.string().min(32),
});
export const credentialsSchema = z.strictObject({
  email: z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(12).max(128),
});
export const emailSchema = credentialsSchema.pick({ email: true });
export const tokenSchema = z.strictObject({
  token: z.string().regex(/^[a-f0-9]{64}$/),
});
export const resetSchema = tokenSchema.extend({
  password: credentialsSchema.shape.password,
});
const valueSchema = z.record(z.string(), z.unknown()).nullable();
const validIdentity = (record: { collection: Collection; key: string }) =>
  record.collection === 'dailyPlans'
    ? isCalendarDate(record.key)
    : z.uuid().safeParse(record.key).success;
export const mutationSchema = z
  .strictObject({
    collection: collectionSchema,
    key: z.string().min(1).max(40),
    baseRevision: revisionSchema,
    before: valueSchema,
    after: valueSchema,
  })
  .refine(validIdentity, { message: 'Invalid record identity', path: ['key'] });
export type Mutation = z.infer<typeof mutationSchema>;
export const groupSchema = z.strictObject({
  operationId: z.uuid(),
  intent: z.literal('guest-copy').optional(),
  mutations: z.array(mutationSchema).min(1).max(100000),
});
export type PushGroup = z.infer<typeof groupSchema>;
export const pushSchema = z.strictObject({
  accountId: z.uuid(),
  timeZone: z.string().refine(isIanaTimeZone),
  group: groupSchema,
});
export const versionedRecordSchema = z
  .strictObject({
    collection: collectionSchema,
    key: z.string(),
    revision: revisionSchema,
    value: valueSchema,
  })
  .refine(validIdentity, { message: 'Invalid record identity', path: ['key'] });
export type VersionedRecord = z.infer<typeof versionedRecordSchema>;
export function naturalKey(
  record: Pick<VersionedRecord, 'collection' | 'value'>,
): string | null {
  const value = record.value;
  if (!value) return null;
  if (record.collection === 'habitCompletions')
    return `${String(value.habitId)}:${String(value.date)}`;
  if (record.collection === 'rewardRedemptions')
    return `${String(value.rewardId)}:${String(value.period)}`;
  if (record.collection === 'weeklyReviews') return String(value.weekStartDate);
  return null;
}
export const changeGroupSchema = z.strictObject({
  cursor: revisionSchema,
  operationId: z.uuid(),
  records: z.array(versionedRecordSchema),
  resolves: z
    .strictObject({ conflictId: z.uuid(), operationId: z.uuid() })
    .optional(),
});
export type ChangeGroup = z.infer<typeof changeGroupSchema>;
export const bootstrapSchema = z.strictObject({
  version: z.literal(syncProtocol),
  accountId: z.uuid(),
  cursor: revisionSchema,
  records: z.array(versionedRecordSchema),
});
export const changesSchema = z.strictObject({
  version: z.literal(syncProtocol),
  accountId: z.uuid(),
  cursor: revisionSchema,
  groups: z.array(changeGroupSchema),
  hasMore: z.boolean(),
});
export const conflictSchema = z.strictObject({
  id: z.uuid(),
  group: groupSchema,
  current: z.array(versionedRecordSchema),
  reason: z.string(),
});
export type SyncConflict = z.infer<typeof conflictSchema>;
export const conflictListSchema = z.strictObject({
  conflicts: z.array(conflictSchema),
});
export const pushResultSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('applied'), change: changeGroupSchema }),
  z.strictObject({ status: z.literal('conflict'), conflict: conflictSchema }),
]);
export type PushResult = z.infer<typeof pushResultSchema>;
export const resolveSchema = z.strictObject({
  accountId: z.uuid(),
  timeZone: z.string().refine(isIanaTimeZone),
  conflictId: z.uuid(),
  operationId: z.uuid(),
  choice: z.enum(['device', 'synced']),
  reviewedProtocol: z.literal(syncProtocol).optional(),
  expected: z.array(versionedRecordSchema).max(100000),
});
export const replaceSchema = z.strictObject({
  accountId: z.uuid(),
  expectedCursor: revisionSchema,
  operationId: z.uuid(),
  data: snapshotSchema,
  timeZone: z.string().refine(isIanaTimeZone),
});

/** Apply only the fields edited on the device, retaining independently changed server fields. */
export function rebase(
  before: Mutation['before'],
  after: Mutation['after'],
  current: Mutation['after'],
): Mutation['after'] {
  if (!after || !current || !before) return after;
  const result = { ...current };
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!same(before[key], after[key])) {
      if (key in after) result[key] = after[key];
      else delete result[key];
    }
  }
  return result;
}
