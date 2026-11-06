import Dexie from 'dexie';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DATABASE_STORES, OrbitDatabase } from './db';
import { exportBackup, restoreBackup } from './backup';
import { createGoal, setGoalStatus } from './repositories/goals';
import { createProject } from './repositories/projects';
import { createTask } from './repositories/tasks';
import { setDailyPriority } from './repositories/daily-plans';
import { createHabit, setHabitCompleted } from './repositories/habits';
import { createCalendarEvent } from './repositories/calendar-events';
import { captureInboxItem } from './repositories/inbox';
import { createReward, redeemReward } from './repositories/rewards';
import { saveWeeklyReview } from './repositories/weekly-reviews';
import { parseBackupText } from '../lib/backup-format';

let database: OrbitDatabase;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-25T12:00:00.000Z'));
  database = new OrbitDatabase(`orbit-phase6-data-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});
async function populated() {
  const goal = await createGoal(database, { title: 'Synthetic backup goal' });
  const project = await createProject(database, {
    title: 'Synthetic backup project',
    goalId: goal.id,
  });
  const task = await createTask(database, {
    title: 'Synthetic backup task',
    projectId: project.id,
    scheduledDate: '2026-10-25',
  });
  await setDailyPriority(database, '2026-10-25', task.id, true);
  await captureInboxItem(database, 'Synthetic capture');
  const habit = await createHabit(database, {
    title: 'Synthetic ritual',
    schedule: { kind: 'daily' },
  });
  await setHabitCompleted(database, habit.id, '2026-10-25', true);
  await createCalendarEvent(database, {
    title: 'Synthetic appointment',
    startsAt: '2026-10-25T10:00:00.123Z',
    endsAt: '2026-10-25T11:00:00.456Z',
    timeZone: 'Europe/Rome',
  });
  const reward = await createReward(database, {
    title: 'Synthetic personal incentive',
    condition: { kind: 'goal_achieved', sourceId: goal.id },
  });
  await setGoalStatus(database, goal.id, 'completed');
  await redeemReward(database, reward.id, 'once');
  await saveWeeklyReview(database, {
    weekStartDate: '2026-10-19',
    wins: 'Synthetic reflection',
    nextFocus: 'Rest and family',
  });
  return parseBackupText(await exportBackup(database));
}
it('roundtrips all eleven nonempty stores with stable relationships, precision and reflections after reopen', async () => {
  const backup = await populated();
  expect(backup.formatVersion).toBe(7);
  expect(backup.schemaVersion).toBe(8);
  for (const records of Object.values(backup.data))
    expect(records).toHaveLength(1);
  await createTask(database, { title: 'Unrelated synthetic change' });
  await restoreBackup(database, backup);
  database.close();
  await database.open();
  expect(parseBackupText(await exportBackup(database)).data).toEqual(
    backup.data,
  );
});
it('imports format 4 into schema 6 without losing any of the eleven collections', async () => {
  const backup = await populated();
  await restoreBackup(database, {
    ...backup,
    formatVersion: 4,
    schemaVersion: 5,
  });
  expect(parseBackupText(await exportBackup(database)).data).toEqual(
    backup.data,
  );
});
it.each([1, 2, 3])(
  'normalizes supported format %s while clearing absent newer stores and preserving every included collection',
  async (formatVersion) => {
    const backup = await populated();
    const {
      goals,
      projects,
      tasks,
      inboxItems,
      dailyPlans,
      habits,
      habitCompletions,
      calendarEvents,
    } = backup.data;
    const data = {
      goals,
      projects,
      tasks,
      inboxItems,
      dailyPlans,
      ...(formatVersion >= 2 ? { habits, habitCompletions } : {}),
      ...(formatVersion >= 3 ? { calendarEvents } : {}),
    };
    await restoreBackup(database, {
      ...backup,
      formatVersion,
      schemaVersion: formatVersion + 1,
      data,
    });
    expect(parseBackupText(await exportBackup(database)).data).toEqual({
      ...data,
      habits: formatVersion >= 2 ? habits : [],
      habitCompletions: formatVersion >= 2 ? habitCompletions : [],
      calendarEvents: formatVersion >= 3 ? calendarEvents : [],
      rewards: [],
      rewardRedemptions: [],
      weeklyReviews: [],
    });
  },
);
it('rejects malformed conditions, orphan references, duplicate weeks/claims and invalid civil/instant values before mutation', async () => {
  const backup = await populated();
  const reward = backup.data.rewards[0];
  const claim = backup.data.rewardRedemptions[0];
  const review = backup.data.weeklyReviews[0];
  if (!reward || !claim || !review)
    throw new Error('Missing synthetic fixture');
  const invalid = [
    {
      ...backup.data,
      rewards: [
        {
          ...reward,
          condition: { kind: 'goal_achieved', sourceId: crypto.randomUUID() },
        },
      ],
    },
    { ...backup.data, rewards: [reward, reward] },
    {
      ...backup.data,
      rewards: [
        {
          ...reward,
          condition: {
            kind: 'habit_weekly',
            sourceId: backup.data.habits[0]?.id,
            target: 8,
          },
        },
      ],
    },
    {
      ...backup.data,
      rewardRedemptions: [{ ...claim, rewardId: crypto.randomUUID() }],
    },
    {
      ...backup.data,
      rewardRedemptions: [claim, { ...claim, id: crypto.randomUUID() }],
    },
    {
      ...backup.data,
      rewardRedemptions: [{ ...claim, redeemedAt: '2026-02-30T10:00:00.000Z' }],
    },
    { ...backup.data, rewardRedemptions: [{ ...claim, period: '2026-10-19' }] },
    { ...backup.data, rewardRedemptions: [{ ...claim, unexpected: true }] },
    {
      ...backup.data,
      weeklyReviews: [review, { ...review, id: crypto.randomUUID() }],
    },
    {
      ...backup.data,
      weeklyReviews: [{ ...review, weekStartDate: '2026-10-20' }],
    },
    { ...backup.data, weeklyReviews: [{ ...review, createdAt: '2026-10-20' }] },
  ];
  for (const data of invalid) {
    await expect(restoreBackup(database, { ...backup, data })).rejects.toThrow(
      'Invalid Orbit backup',
    );
    expect(parseBackupText(await exportBackup(database)).data).toEqual(
      backup.data,
    );
  }
});
it('rolls back every clear and write when insertion into the final weeklyReviews store fails', async () => {
  const backup = await populated();
  const replacement = structuredClone(backup);
  for (const task of replacement.data.tasks)
    task.title = 'Uncommitted replacement';
  const fail = () => {
    throw new DOMException(
      'Synthetic final-store failure',
      'QuotaExceededError',
    );
  };
  database.weeklyReviews.hook('creating', fail);
  await expect(restoreBackup(database, replacement)).rejects.toThrow(
    'previous local data was kept',
  );
  database.weeklyReviews.hook('creating').unsubscribe(fail);
  expect(parseBackupText(await exportBackup(database)).data).toEqual(
    backup.data,
  );
});

async function legacyV4() {
  const backup = await populated();
  database.close();
  // A different synthetic database contains the released schema, not downgraded user data.
  const legacy = new Dexie(`${database.name}-legacy`);
  legacy.version(1).stores(DATABASE_STORES);
  legacy.version(2).stores({ dailyPlans: 'date, *taskIds' });
  legacy.version(3).stores({
    habits: 'id, status',
    habitCompletions: 'id, habitId, &[habitId+date]',
  });
  legacy.version(4).stores({ calendarEvents: 'id, endsAt' });
  const {
    goals,
    projects,
    tasks,
    inboxItems,
    dailyPlans,
    habits,
    habitCompletions,
    calendarEvents,
  } = backup.data;
  const data = {
    goals,
    projects,
    tasks,
    inboxItems,
    dailyPlans,
    habits,
    habitCompletions,
    calendarEvents,
  };
  for (const [name, records] of Object.entries(data))
    await legacy.table(name).bulkAdd(records);
  legacy.close();
  return { legacy, data };
}
it('migrates a populated released v4 database with all eight collections untouched and usable new indexes/stores', async () => {
  const { legacy, data } = await legacyV4();
  const upgraded = new OrbitDatabase(legacy.name);
  try {
    await upgraded.open();
    expect(upgraded.verno).toBe(8);
    for (const [name, records] of Object.entries(data))
      expect(await upgraded.table(name).toArray()).toEqual(records);
    expect(await upgraded.rewards.count()).toBe(0);
    expect(await upgraded.weeklyReviews.count()).toBe(0);
    expect(
      await upgraded.habitCompletions
        .where('date')
        .equals('2026-10-25')
        .count(),
    ).toBe(1);
    const habit = data.habits[0];
    if (!habit) throw new Error('Missing synthetic habit');
    const reward = await createReward(upgraded, {
      title: 'Migrated reward',
      condition: { kind: 'habit_weekly', sourceId: habit.id, target: 1 },
    });
    await redeemReward(upgraded, reward.id, '2026-10-19');
    await saveWeeklyReview(upgraded, { weekStartDate: '2026-10-19' });
  } finally {
    await upgraded.delete();
  }
});
it('aborts a v5 upgrade without touching any original record and allows a safe retry', async () => {
  const { legacy, data } = await legacyV4();
  const upgraded = new OrbitDatabase(legacy.name);
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const original = IDBDatabase.prototype.createObjectStore;
  const spy = vi
    .spyOn(IDBDatabase.prototype, 'createObjectStore')
    .mockImplementation(function (this: IDBDatabase, name, options) {
      if (name === 'weeklyReviews')
        throw new DOMException('Synthetic migration failure', 'AbortError');
      return original.call(this, name, options);
    });
  try {
    await expect(upgraded.open()).rejects.toThrow();
  } finally {
    spy.mockRestore();
  }
  try {
    await legacy.open();
    expect(legacy.verno).toBe(4);
    for (const [name, records] of Object.entries(data))
      expect(await legacy.table(name).toArray()).toEqual(records);
    expect(legacy.tables.some((item) => item.name === 'rewards')).toBe(false);
    legacy.close();
    await upgraded.open();
    expect(upgraded.verno).toBe(8);
  } finally {
    legacy.close();
    await upgraded.delete();
  }
});
