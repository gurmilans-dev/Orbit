import type {
  GoalDraft,
  GoalPatch,
  ProjectDraft,
  ProjectPatch,
} from '../../types/domain';

export function goalChanges(before: GoalDraft, after: GoalDraft): GoalPatch {
  return {
    ...(before.title !== after.title ? { title: after.title } : {}),
    ...(before.description !== after.description
      ? { description: after.description }
      : {}),
    ...(before.horizon !== after.horizon ? { horizon: after.horizon } : {}),
    ...(before.targetDate !== after.targetDate
      ? { targetDate: after.targetDate }
      : {}),
  };
}
export function projectChanges(
  before: ProjectDraft,
  after: ProjectDraft,
): ProjectPatch {
  return {
    ...(before.title !== after.title ? { title: after.title } : {}),
    ...(before.description !== after.description
      ? { description: after.description }
      : {}),
    ...(before.goalId !== after.goalId ? { goalId: after.goalId } : {}),
  };
}
