import {
  collections,
  recordKey,
  snapshotSchema,
  type Snapshot,
} from './contracts';
import { same } from './equality';

/** Validate the whole account inside its serialization lock, after staging a transaction. */
export function validateGraph(input: unknown): Snapshot {
  const data = snapshotSchema.parse(input);
  const fail = (message: string): never => {
    throw new Error(message);
  };
  for (const name of collections) {
    const keys = data[name].map((row) => recordKey(name, row));
    if (new Set(keys).size !== keys.length)
      fail(`Duplicate identifiers in ${name}`);
  }
  const goals = new Set(data.goals.map((r) => r.id));
  const projects = new Set(data.projects.map((r) => r.id));
  const tasks = new Map(data.tasks.map((r) => [r.id, r]));
  const habits = new Set(data.habits.map((r) => r.id));
  const rewards = new Set(data.rewards.map((r) => r.id));
  for (const project of data.projects)
    if (project.goalId && !goals.has(project.goalId))
      fail('A project references a missing goal');
  for (const task of data.tasks)
    if (task.projectId && !projects.has(task.projectId))
      fail('A task references a missing project');
  for (const plan of data.dailyPlans)
    for (const id of plan.taskIds) {
      const task = tasks.get(id);
      if (
        !task ||
        task.scheduledDate !== plan.date ||
        task.status === 'cancelled'
      )
        fail(
          'A daily priority must reference an activity scheduled for that date',
        );
    }
  const unique = (keys: string[]) => {
    if (new Set(keys).size !== keys.length)
      fail('A unique habit date, reward claim or weekly review already exists');
  };
  for (const completion of data.habitCompletions)
    if (!habits.has(completion.habitId))
      fail('A completion references a missing habit');
  unique(data.habitCompletions.map((r) => `${r.habitId}:${r.date}`));
  unique(data.rewardRedemptions.map((r) => `${r.rewardId}:${r.period}`));
  unique(data.weeklyReviews.map((r) => r.weekStartDate));
  for (const reward of data.rewards) {
    const ids =
      reward.condition.kind === 'habit_weekly'
        ? habits
        : reward.condition.kind === 'goal_achieved'
          ? goals
          : projects;
    if (!ids.has(reward.condition.sourceId))
      fail('A reward references a missing source');
  }
  for (const redemption of data.rewardRedemptions)
    if (!rewards.has(redemption.rewardId))
      fail('A redemption references a missing reward');
  return data;
}

/** New claims are checked against current source state; existing snapshots stay immutable. */
export function validateClaims(before: Snapshot, after: Snapshot): void {
  const previous = new Map(before.rewardRedemptions.map((r) => [r.id, r]));
  const rewards = new Map(after.rewards.map((r) => [r.id, r]));
  const habits = new Map(after.habits.map((r) => [r.id, r]));
  const goals = new Map(after.goals.map((r) => [r.id, r]));
  const projects = new Map(after.projects.map((r) => [r.id, r]));
  const completions = new Set(
    after.habitCompletions.map((r) => `${r.habitId}/${r.date}`),
  );
  for (const claim of after.rewardRedemptions) {
    const old = previous.get(claim.id);
    if (old) {
      if (!same(old, claim)) throw new Error('Reward history is immutable');
      continue;
    }
    const reward = rewards.get(claim.rewardId);
    if (
      !reward ||
      reward.status !== 'active' ||
      !same(reward.condition, claim.condition) ||
      reward.title !== claim.rewardTitle
    )
      throw new Error('Reward claim is no longer eligible');
    const condition = reward.condition;
    const source =
      condition.kind === 'habit_weekly'
        ? habits.get(condition.sourceId)
        : condition.kind === 'goal_achieved'
          ? goals.get(condition.sourceId)
          : projects.get(condition.sourceId);
    if (
      !source ||
      source.status === 'archived' ||
      source.title !== claim.sourceTitle
    )
      throw new Error('Reward source is unavailable');
    if (condition.kind === 'habit_weekly') {
      const day = new Date(`${claim.period}T12:00:00Z`);
      let count = 0;
      for (let i = 0; i < 7; i++) {
        if (
          completions.has(
            `${condition.sourceId}/${day.toISOString().slice(0, 10)}`,
          )
        )
          count++;
        day.setUTCDate(day.getUTCDate() + 1);
      }
      if (count < condition.target)
        throw new Error('Reward target has not been met');
    } else if (source.status !== 'completed')
      throw new Error('Reward source is not completed');
  }
}
