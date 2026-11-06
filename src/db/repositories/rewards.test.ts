import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import {
  createReward,
  updateReward,
  setRewardArchived,
  redeemReward,
  deleteReward,
  readRewardData,
} from './rewards';
import {
  createHabit,
  setHabitCompleted,
  setHabitArchived,
  deleteHabit,
} from './habits';
import { createGoal, setGoalStatus, deleteGoal } from './goals';
import { createProject, setProjectStatus, deleteProject } from './projects';
import { rewardEligibility } from '../../features/rewards/reward-rules';
import {
  rewardConditionSchema,
  rewardRedemptionSchema,
} from '../../types/domain';

let database: OrbitDatabase;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-25T12:00:00.000Z'));
  database = new OrbitDatabase(`orbit-reward-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});

async function weekly(target = 4) {
  const habit = await createHabit(database, {
    title: 'Synthetic walks',
    schedule: { kind: 'weekly_target', target: 3 },
  });
  const reward = await createReward(database, {
    title: 'Synthetic movie night',
    condition: { kind: 'habit_weekly', sourceId: habit.id, target },
  });
  return { habit, reward };
}
async function readyGoal() {
  const goal = await createGoal(database, {
    title: 'Synthetic personal milestone',
  });
  const reward = await createReward(database, {
    title: 'Synthetic celebration',
    condition: { kind: 'goal_achieved', sourceId: goal.id },
  });
  await setGoalStatus(database, goal.id, 'completed');
  return { goal, reward };
}
describe('optional rewards and stable redemption history', () => {
  it('validates the deliberate condition union, distinct-day targets and matching redemption periods', () => {
    const sourceId = crypto.randomUUID();
    for (const input of [
      { kind: 'habit_weekly', sourceId, target: 0 },
      { kind: 'habit_weekly', sourceId, target: 8 },
      { kind: 'habit_weekly', sourceId, target: 1.5 },
      { kind: 'goal_achieved', sourceId: 'bad' },
      { kind: 'javascript', expression: 'true' },
      { kind: 'project_completed', sourceId, target: 3 },
    ])
      expect(rewardConditionSchema.safeParse(input).success).toBe(false);
    const base = {
      id: crypto.randomUUID(),
      rewardId: crypto.randomUUID(),
      rewardTitle: 'Synthetic',
      sourceTitle: 'Source',
      redeemedAt: new Date().toISOString(),
    };
    expect(
      rewardRedemptionSchema.safeParse({
        ...base,
        period: '2026-10-20',
        condition: { kind: 'habit_weekly', sourceId, target: 1 },
      }).success,
    ).toBe(false);
    expect(
      rewardRedemptionSchema.safeParse({
        ...base,
        period: 'once',
        condition: { kind: 'habit_weekly', sourceId, target: 1 },
      }).success,
    ).toBe(false);
    expect(
      rewardRedemptionSchema.safeParse({
        ...base,
        period: '2026-10-19',
        condition: { kind: 'goal_achieved', sourceId },
      }).success,
    ).toBe(false);
  });
  it('rejects missing sources for all three condition kinds and malformed titles without committing', async () => {
    for (const condition of [
      { kind: 'habit_weekly', sourceId: crypto.randomUUID(), target: 4 },
      { kind: 'goal_achieved', sourceId: crypto.randomUUID() },
      { kind: 'project_completed', sourceId: crypto.randomUUID() },
    ] as const)
      await expect(
        createReward(database, { title: 'Synthetic', condition }),
      ).rejects.toThrow('existing source');
    const { habit } = await weekly();
    await expect(
      createReward(database, {
        title: ' ',
        condition: { kind: 'habit_weekly', sourceId: habit.id, target: 4 },
      }),
    ).rejects.toThrow();
    expect(await database.rewards.count()).toBe(1);
  });
  it('counts distinct local dates only in Monday–Sunday, permits extra unscheduled days, and never claims automatically', async () => {
    const { habit, reward } = await weekly();
    await setHabitCompleted(database, habit.id, '2026-10-18', true);
    for (const date of ['2026-10-19', '2026-10-20', '2026-10-21']) {
      await setHabitCompleted(database, habit.id, date, true);
      await setHabitCompleted(database, habit.id, date, true);
    }
    let data = await readRewardData(database);
    expect(
      rewardEligibility(reward, data, data.redemptions, '2026-10-25'),
    ).toMatchObject({ count: 3, available: false, period: '2026-10-19' });
    await expect(
      redeemReward(database, reward.id, '2026-10-19'),
    ).rejects.toThrow('no longer available');
    await setHabitCompleted(database, habit.id, '2026-10-25', true);
    data = await readRewardData(database);
    expect(rewardEligibility(reward, data, [], '2026-10-25').available).toBe(
      true,
    );
    expect(await database.rewardRedemptions.count()).toBe(0);
    await redeemReward(database, reward.id, '2026-10-19');
    expect(await database.habitCompletions.count()).toBe(5);
    database.close();
    await database.open();
    expect((await readRewardData(database)).redemptions).toHaveLength(1);
  });
  it('preserves prior weekly claims on rollover and rejects a stale-week confirmation', async () => {
    const { habit, reward } = await weekly(1);
    await setHabitCompleted(database, habit.id, '2026-10-25', true);
    await redeemReward(database, reward.id, '2026-10-19');
    const first = await database.rewardRedemptions.toArray();
    vi.setSystemTime(new Date('2026-10-26T10:00:00.000Z'));
    await expect(
      redeemReward(database, reward.id, '2026-10-19'),
    ).rejects.toThrow('period changed');
    await expect(
      redeemReward(database, reward.id, '2026-10-26'),
    ).rejects.toThrow('no longer available');
    await setHabitCompleted(database, habit.id, '2026-10-26', true);
    await redeemReward(database, reward.id, '2026-10-26');
    expect(await database.rewardRedemptions.count()).toBe(2);
    expect(await database.rewardRedemptions.get(first[0]?.id ?? '')).toEqual(
      first[0],
    );
  });
  it('serializes repeated redemption intents across connections and enforces a unique index independently', async () => {
    const { reward } = await readyGoal();
    const other = new OrbitDatabase(database.name);
    try {
      await Promise.all([
        redeemReward(database, reward.id, 'once'),
        redeemReward(other, reward.id, 'once'),
        redeemReward(database, reward.id, 'once'),
      ]);
      const claims = await database.rewardRedemptions.toArray();
      expect(claims).toHaveLength(1);
      const claim = claims[0];
      if (!claim) throw new Error('Missing synthetic redemption');
      await expect(
        database.rewardRedemptions.add({
          ...claim,
          id: crypto.randomUUID(),
        }),
      ).rejects.toThrow();
    } finally {
      other.close();
    }
  });
  it('requires actual manual goal/project completion; reopening removes unclaimed eligibility but preserves claims', async () => {
    const goal = await createGoal(database, { title: 'Synthetic goal' });
    const project = await createProject(database, {
      title: 'Synthetic project',
      goalId: goal.id,
    });
    const goalReward = await createReward(database, {
      title: 'Goal reward',
      condition: { kind: 'goal_achieved', sourceId: goal.id },
    });
    const projectReward = await createReward(database, {
      title: 'Project reward',
      condition: { kind: 'project_completed', sourceId: project.id },
    });
    await expect(redeemReward(database, goalReward.id, 'once')).rejects.toThrow(
      'no longer available',
    );
    await setProjectStatus(database, project.id, 'completed');
    await redeemReward(database, projectReward.id, 'once');
    await expect(redeemReward(database, goalReward.id, 'once')).rejects.toThrow(
      'no longer available',
    );
    await setGoalStatus(database, goal.id, 'completed');
    await setGoalStatus(database, goal.id, 'active');
    await expect(redeemReward(database, goalReward.id, 'once')).rejects.toThrow(
      'no longer available',
    );
    await setProjectStatus(database, project.id, 'active');
    const data = await readRewardData(database);
    expect(
      rewardEligibility(projectReward, data, data.redemptions, '2026-10-25')
        .redemption,
    ).toBeDefined();
    await redeemReward(database, projectReward.id, 'once');
    expect(await database.rewardRedemptions.count()).toBe(1);
  });
  it('re-evaluates corrected habit data, archives both reward/source consistently and keeps historical snapshots', async () => {
    const { habit, reward } = await weekly(1);
    await setHabitCompleted(database, habit.id, '2026-10-25', true);
    await setHabitCompleted(database, habit.id, '2026-10-25', false);
    await expect(
      redeemReward(database, reward.id, '2026-10-19'),
    ).rejects.toThrow('no longer available');
    await setHabitCompleted(database, habit.id, '2026-10-25', true);
    await setHabitArchived(database, habit.id, true);
    await expect(
      redeemReward(database, reward.id, '2026-10-19'),
    ).rejects.toThrow('no longer available');
    await setHabitArchived(database, habit.id, false);
    await setRewardArchived(database, reward.id, true);
    await expect(
      redeemReward(database, reward.id, '2026-10-19'),
    ).rejects.toThrow('no longer available');
    await setRewardArchived(database, reward.id, false);
    await redeemReward(database, reward.id, '2026-10-19');
    const snapshot = await database.rewardRedemptions.toArray();
    await setHabitCompleted(database, habit.id, '2026-10-25', false);
    await updateReward(database, reward.id, {
      title: 'Changed title',
      condition: { kind: 'habit_weekly', sourceId: habit.id, target: 7 },
    });
    expect(await database.rewardRedemptions.toArray()).toEqual(snapshot);
    expect((await readRewardData(database)).redemptions[0]?.rewardTitle).toBe(
      'Synthetic movie night',
    );
  });
  it('allows reassigning sources without resetting one-time history and blocks deletion until live dependencies are resolved', async () => {
    const { goal, reward } = await readyGoal();
    await redeemReward(database, reward.id, 'once');
    await setRewardArchived(database, reward.id, true);
    await expect(deleteGoal(database, goal.id)).rejects.toThrow(
      'depends on this item',
    );
    await expect(deleteReward(database, reward.id)).rejects.toThrow(
      'redemption history',
    );
    const other = await createGoal(database, { title: 'Another source' });
    await updateReward(database, reward.id, {
      condition: { kind: 'goal_achieved', sourceId: other.id },
    });
    await deleteGoal(database, goal.id);
    await setGoalStatus(database, other.id, 'completed');
    await setRewardArchived(database, reward.id, false);
    await redeemReward(database, reward.id, 'once');
    expect(await database.rewardRedemptions.count()).toBe(1);
    expect((await database.rewardRedemptions.toArray())[0]?.sourceTitle).toBe(
      goal.title,
    );
  });
  it('blocks habit/project deletion before any cleanup and permits removal of an archived unused reward', async () => {
    const { habit, reward } = await weekly(1);
    await setHabitCompleted(database, habit.id, '2026-10-25', true);
    await expect(deleteHabit(database, habit.id)).rejects.toThrow(
      'depends on this item',
    );
    expect(await database.habitCompletions.count()).toBe(1);
    const project = await createProject(database, {
      title: 'Synthetic dependency',
    });
    await updateReward(database, reward.id, {
      condition: { kind: 'project_completed', sourceId: project.id },
    });
    await expect(deleteProject(database, project.id)).rejects.toThrow(
      'depends on this item',
    );
    await deleteHabit(database, habit.id);
    await expect(deleteReward(database, reward.id)).rejects.toThrow('Archive');
    await setRewardArchived(database, reward.id, true);
    await deleteReward(database, reward.id);
    await deleteProject(database, project.id);
    expect(await database.rewards.count()).toBe(0);
  });
  it('serializes source deletion against reward creation without introducing an orphan', async () => {
    const goal = await createGoal(database, { title: 'Synthetic race' });
    const other = new OrbitDatabase(database.name);
    try {
      const results = await Promise.allSettled([
        createReward(database, {
          title: 'Synthetic',
          condition: { kind: 'goal_achieved', sourceId: goal.id },
        }),
        deleteGoal(other, goal.id),
      ]);
      expect(
        results.filter((item) => item.status === 'fulfilled'),
      ).toHaveLength(1);
      const data = await readRewardData(database);
      for (const item of data.rewards)
        expect(
          data.goals.some((source) => source.id === item.condition.sourceId),
        ).toBe(true);
    } finally {
      other.close();
    }
  });
  it('retains source and history after native save failures, and rejects stale definitions on confirmation', async () => {
    const { reward } = await readyGoal();
    const fail = () => {
      throw new DOMException('Synthetic quota', 'QuotaExceededError');
    };
    database.rewardRedemptions.hook('creating', fail);
    await expect(redeemReward(database, reward.id, 'once')).rejects.toThrow(
      'No redemption was saved',
    );
    database.rewardRedemptions.hook('creating').unsubscribe(fail);
    expect(await database.rewardRedemptions.count()).toBe(0);
    database.rewards.hook('updating', fail);
    await expect(
      updateReward(database, reward.id, { title: 'Failed title' }),
    ).rejects.toThrow('could not be updated');
    database.rewards.hook('updating').unsubscribe(fail);
    expect(await database.rewards.get(reward.id)).toEqual(reward);
    vi.setSystemTime(new Date('2026-10-25T12:01:00.000Z'));
    await updateReward(database, reward.id, { title: 'New title' });
    await expect(
      redeemReward(database, reward.id, 'once', reward.updatedAt),
    ).rejects.toThrow('reward changed');
    await redeemReward(database, reward.id, 'once');
  });
});
