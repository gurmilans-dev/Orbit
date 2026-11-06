import { startOfWeek } from '../../lib/dates';
import { weeklyCompletionCount } from '../habits/habit-rules';
import type {
  Goal,
  Habit,
  HabitCompletion,
  Project,
  Reward,
  RewardCondition,
  RewardRedemption,
} from '../../types/domain';
import { pick } from '../../i18n/active';
import { rewardMessages } from './reward-messages';

export type RewardSources = {
  goals: Goal[];
  projects: Project[];
  habits: Habit[];
  completions: HabitCompletion[];
};

export function rewardSource(
  condition: RewardCondition,
  sources: RewardSources,
) {
  return (
    condition.kind === 'habit_weekly'
      ? sources.habits
      : condition.kind === 'goal_achieved'
        ? sources.goals
        : sources.projects
  ).find((item) => item.id === condition.sourceId);
}

export function conditionLabel(
  condition: RewardCondition,
  sourceTitle: string,
): string {
  const t = pick(rewardMessages);
  return condition.kind === 'habit_weekly'
    ? t.habitCondition(condition.target, sourceTitle)
    : condition.kind === 'goal_achieved'
      ? t.goalCondition(sourceTitle)
      : t.projectCondition(sourceTitle);
}

export function rewardEligibility(
  reward: Reward,
  sources: RewardSources,
  history: RewardRedemption[],
  today: string,
) {
  const period =
    reward.condition.kind === 'habit_weekly' ? startOfWeek(today) : 'once';
  const redemption = history.find(
    (item) => item.rewardId === reward.id && item.period === period,
  );
  const source = rewardSource(reward.condition, sources);
  const count =
    reward.condition.kind === 'habit_weekly'
      ? weeklyCompletionCount(
          sources.completions.filter((item) => item.date <= today),
          reward.condition.sourceId,
          today,
        )
      : 0;
  const met =
    reward.condition.kind === 'habit_weekly'
      ? count >= reward.condition.target
      : source?.status === 'completed';
  const available =
    reward.status === 'active' &&
    source !== undefined &&
    source.status !== 'archived' &&
    met &&
    !redemption;
  const t = pick(rewardMessages);
  const message = redemption
    ? t.enjoyedForPeriod
    : reward.status === 'archived'
      ? t.rewardArchived
      : !source
        ? t.sourceUnavailable
        : source.status === 'archived'
          ? t.sourceArchived
          : available
            ? t.available
            : reward.condition.kind === 'habit_weekly'
              ? t.daysRecorded(count, reward.condition.target)
              : reward.condition.kind === 'goal_achieved'
                ? t.waitingGoal
                : t.waitingProject;
  return { period, redemption, source, count, available, message };
}
