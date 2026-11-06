import type { Reward, RewardDraft } from '../../types/domain';

export function changedRewardFields(before: Reward, after: RewardDraft) {
  return {
    ...(before.title !== after.title ? { title: after.title } : {}),
    ...(before.description !== after.description
      ? { description: after.description }
      : {}),
    ...(JSON.stringify(before.condition) !== JSON.stringify(after.condition)
      ? { condition: after.condition }
      : {}),
  };
}
