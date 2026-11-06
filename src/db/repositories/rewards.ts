import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import { ActionError } from '../../lib/action-errors';
import { localDay, startOfWeek } from '../../lib/dates';
import {
  rewardEligibility,
  rewardSource,
  type RewardSources,
} from '../../features/rewards/reward-rules';
import {
  goalSchema,
  habitSchema,
  habitCompletionSchema,
  projectSchema,
  rewardSchema,
  rewardDraftSchema,
  rewardPatchSchema,
  rewardRedemptionSchema,
  type Reward,
  type RewardDraft,
  type RewardPatch,
} from '../../types/domain';

function stores(database: OrbitDatabase) {
  return [
    database.rewards,
    database.rewardRedemptions,
    database.habits,
    database.habitCompletions,
    database.goals,
    database.projects,
  ];
}
async function requireReward(
  database: OrbitDatabase,
  id: string,
): Promise<Reward> {
  rewardSchema.shape.id.parse(id);
  const item = await database.rewards.get(id);
  if (!item)
    throw new ActionError(
      'This reward no longer exists. Reload Rewards to continue.',
    );
  return rewardSchema.parse(item);
}
async function assertSource(
  database: OrbitDatabase,
  reward: Reward,
): Promise<void> {
  const { kind, sourceId } = reward.condition;
  const source =
    kind === 'habit_weekly'
      ? await database.habits.get(sourceId)
      : kind === 'goal_achieved'
        ? await database.goals.get(sourceId)
        : await database.projects.get(sourceId);
  if (!source)
    throw new ActionError(
      'Choose an existing source. It may have been deleted.',
    );
  if (kind === 'habit_weekly') habitSchema.parse(source);
  else if (kind === 'goal_achieved') goalSchema.parse(source);
  else projectSchema.parse(source);
}
async function sources(
  database: OrbitDatabase,
  today: string,
): Promise<RewardSources> {
  return {
    goals: (await database.goals.toArray()).map((item) =>
      goalSchema.parse(item),
    ),
    projects: (await database.projects.toArray()).map((item) =>
      projectSchema.parse(item),
    ),
    habits: (await database.habits.toArray()).map((item) =>
      habitSchema.parse(item),
    ),
    completions: (
      await database.habitCompletions
        .where('date')
        .between(startOfWeek(today), today, true, true)
        .toArray()
    ).map((item) => habitCompletionSchema.parse(item)),
  };
}
export async function readRewardData(
  database: OrbitDatabase,
  today = localDay(),
) {
  try {
    return await database.transaction('r', stores(database), async () => {
      const data = await sources(database, today);
      const rewards = (await database.rewards.toArray()).map((item) =>
        rewardSchema.parse(item),
      );
      const redemptions = (await database.rewardRedemptions.toArray()).map(
        (item) => rewardRedemptionSchema.parse(item),
      );
      const ids = new Set(rewards.map((item) => item.id));
      if (
        rewards.some((item) => !rewardSource(item.condition, data)) ||
        redemptions.some((item) => !ids.has(item.rewardId)) ||
        data.completions.some(
          (item) => !data.habits.some((habit) => habit.id === item.habitId),
        )
      )
        throw new ActionError(
          'A reward relationship is missing. Stored data has not been changed.',
        );
      return {
        ...data,
        rewards: rewards.sort(
          (a, b) =>
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
        ),
        redemptions: redemptions.sort(
          (a, b) =>
            b.redeemedAt.localeCompare(a.redeemedAt) ||
            a.id.localeCompare(b.id),
        ),
      };
    });
  } catch (cause) {
    throw new PersistenceError(
      'Rewards could not be loaded. Your records have not been changed. Try again.',
      cause,
    );
  }
}
export type RewardData = Awaited<ReturnType<typeof readRewardData>>;

export async function createReward(
  database: OrbitDatabase,
  input: RewardDraft,
): Promise<Reward> {
  const now = new Date().toISOString();
  const reward = rewardSchema.parse({
    ...rewardDraftSchema.parse(input),
    id: crypto.randomUUID(),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.transaction('rw', stores(database), async () => {
      await assertSource(database, reward);
      await database.rewards.add(reward);
    });
    return reward;
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The reward could not be saved. Keep your draft and try again.',
      cause,
    );
  }
}
export async function updateReward(
  database: OrbitDatabase,
  id: string,
  input: RewardPatch,
): Promise<void> {
  const patch = rewardPatchSchema.parse(input);
  try {
    await database.transaction('rw', stores(database), async () => {
      const current = await requireReward(database, id);
      const reward = rewardSchema.parse({
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      });
      await assertSource(database, reward);
      await database.rewards.put(reward);
    });
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The reward could not be updated. Your draft and redemption history were kept.',
      cause,
    );
  }
}
export async function setRewardArchived(
  database: OrbitDatabase,
  id: string,
  archived: boolean,
): Promise<void> {
  try {
    await database.transaction('rw', database.rewards, async () => {
      const current = await requireReward(database, id);
      const status = archived ? 'archived' : 'active';
      if (current.status !== status)
        await database.rewards.put({
          ...current,
          status,
          updatedAt: new Date().toISOString(),
        });
    });
  } catch (cause) {
    throw new PersistenceError(
      'The reward status could not be saved. History was kept. Try again.',
      cause,
    );
  }
}
export async function deleteReward(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.rewards,
      database.rewardRedemptions,
      async () => {
        const current = await requireReward(database, id);
        if (current.status !== 'archived')
          throw new ActionError(
            'Archive this reward before permanently removing it.',
          );
        if (
          await database.rewardRedemptions.where('rewardId').equals(id).count()
        )
          throw new ActionError(
            'This reward has redemption history. Keep it archived or reassign its source; its history cannot be deleted here.',
          );
        await database.rewards.delete(id);
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The reward could not be removed. Your records were kept.',
      cause,
    );
  }
}
/** Rechecks current data inside a shared write lock; repeated intents return the same claim. */
export async function redeemReward(
  database: OrbitDatabase,
  id: string,
  expectedPeriod: string,
  expectedUpdatedAt?: string,
): Promise<void> {
  try {
    await database.transaction('rw', stores(database), async () => {
      const today = localDay();
      const reward = await requireReward(database, id);
      if (
        expectedUpdatedAt !== undefined &&
        reward.updatedAt !== expectedUpdatedAt
      )
        throw new ActionError(
          'This reward changed. Close this confirmation and review its condition again.',
        );
      const data = await sources(database, today);
      const history = (
        await database.rewardRedemptions.where('rewardId').equals(id).toArray()
      ).map((item) => rewardRedemptionSchema.parse(item));
      const state = rewardEligibility(reward, data, history, today);
      if (state.period !== expectedPeriod)
        throw new ActionError(
          'The reward period changed. Close this confirmation and check the current week.',
        );
      if (state.redemption) return;
      if (!state.available || !state.source)
        throw new ActionError(
          'This reward is no longer available. Check its condition and current source data.',
        );
      await database.rewardRedemptions.add(
        rewardRedemptionSchema.parse({
          id: crypto.randomUUID(),
          rewardId: reward.id,
          period: state.period,
          redeemedAt: new Date().toISOString(),
          rewardTitle: reward.title,
          sourceTitle: state.source.title,
          condition: reward.condition,
        }),
      );
    });
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'Enjoyment could not be recorded. No redemption was saved. Please try again.',
      cause,
    );
  }
}
