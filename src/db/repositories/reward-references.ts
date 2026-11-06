import type { OrbitDatabase } from '../db';
import { ActionError } from '../../lib/action-errors';
import { rewardSchema, type RewardCondition } from '../../types/domain';

/** Called within the source deletion transaction; reward assignment locks the same stores. */
export async function assertNoDependentRewards(
  database: OrbitDatabase,
  sourceId: string,
  kind: RewardCondition['kind'],
): Promise<void> {
  const rewards = (
    await database.rewards
      .where('condition.sourceId')
      .equals(sourceId)
      .toArray()
  )
    .map((item) => rewardSchema.parse(item))
    .filter((item) => item.condition.kind === kind);
  if (rewards.length)
    throw new ActionError(
      `“${rewards[0]?.title}” depends on this item. In Rewards, reassign its condition or remove it if it has no redemption history. Archived rewards also keep their references. You can keep this source archived instead.`,
    );
}
