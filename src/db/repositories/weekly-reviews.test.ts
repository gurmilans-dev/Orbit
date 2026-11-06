import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import { createTask, setTaskCompleted } from './tasks';
import { createHabit, setHabitCompleted } from './habits';
import { createGoal, setGoalStatus } from './goals';
import { createProject, setProjectStatus } from './projects';
import { readWeeklyReviewData, saveWeeklyReview } from './weekly-reviews';
import {
  completedTasksInWeek,
  reviewHabitSummaries,
  reviewInterval,
} from '../../features/review/review-rules';
import { weeklyReviewDraftSchema } from '../../types/domain';

let database: OrbitDatabase;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-25T12:00:00.000Z'));
  database = new OrbitDatabase(`orbit-review-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});

it('validates Monday-based civil keys, optional reflections and bounded plain text', () => {
  expect(
    weeklyReviewDraftSchema.parse({ weekStartDate: '2026-10-19' }),
  ).toEqual({ weekStartDate: '2026-10-19' });
  for (const weekStartDate of [
    '2026-10-20',
    '2026-02-30',
    '2026-10-19T00:00:00Z',
  ])
    expect(weeklyReviewDraftSchema.safeParse({ weekStartDate }).success).toBe(
      false,
    );
  expect(
    weeklyReviewDraftSchema.safeParse({
      weekStartDate: '2026-10-19',
      wins: 'x'.repeat(10001),
    }).success,
  ).toBe(false);
});
it.each([
  ['2026-03-23', 'Europe/Rome', 167],
  ['2026-10-19', 'Europe/Rome', 169],
  ['2026-03-02', 'America/New_York', 167],
  ['2026-10-26', 'America/New_York', 169],
  ['2025-12-29', 'Europe/Rome', 168],
])(
  'uses Monday–Sunday boundaries including DST/year transitions for %s in %s',
  (week, zone, hours) => {
    const range = reviewInterval(String(week), String(zone));
    expect((Date.parse(range.end) - Date.parse(range.start)) / 3600000).toBe(
      hours,
    );
  },
);
it('summarizes by actual local completion instants with inclusive start/exclusive end, never scheduled date', async () => {
  const task = await createTask(database, {
    title: 'Synthetic local boundary',
    scheduledDate: '2026-10-25',
  });
  await setTaskCompleted(database, task.id, true);
  const completed = await database.tasks.get(task.id);
  if (!completed) throw new Error('Missing synthetic fixture');
  const range = reviewInterval('2026-10-19', 'Europe/Rome');
  const all = [
    {
      ...completed,
      id: crypto.randomUUID(),
      completedAt: range.start,
      scheduledDate: '2030-01-01',
    },
    {
      ...completed,
      id: crypto.randomUUID(),
      completedAt: new Date(Date.parse(range.start) - 1).toISOString(),
    },
    {
      ...completed,
      id: crypto.randomUUID(),
      completedAt: new Date(Date.parse(range.end) - 1).toISOString(),
    },
    { ...completed, id: crypto.randomUUID(), completedAt: range.end },
  ];
  expect(
    completedTasksInWeek(all, '2026-10-19', 'Europe/Rome').map(
      (item) => item.id,
    ),
  ).toEqual([all[2]?.id, all[0]?.id]);
  await database.tasks.clear();
  await database.tasks.bulkAdd(all);
  expect(
    (await readWeeklyReviewData(database, '2026-10-19', 'Europe/Rome')).tasks,
  ).toHaveLength(2);
  expect(
    (await readWeeklyReviewData(database, '2026-10-12', 'Europe/Rome')).tasks,
  ).toHaveLength(1);
});
it('uses actual distinct habit dates, current schedules and targets, with no invented missed days', async () => {
  const habit = await createHabit(database, {
    title: 'Synthetic selected weekdays',
    schedule: { kind: 'specific_weekdays', days: [1] },
  });
  const flexible = await createHabit(database, {
    title: 'Synthetic flexible',
    schedule: { kind: 'weekly_target', target: 4 },
  });
  for (const date of ['2026-10-19', '2026-10-20', '2026-10-25'])
    await setHabitCompleted(database, habit.id, date, true);
  await setHabitCompleted(database, flexible.id, '2026-10-25', true);
  const data = await readWeeklyReviewData(
    database,
    '2026-10-19',
    'Europe/Rome',
  );
  const summaries = reviewHabitSummaries(
    data.habits,
    data.completions,
    '2026-10-19',
    'Europe/Rome',
  );
  expect(summaries.find((item) => item.habit.id === habit.id)).toMatchObject({
    count: 3,
    scheduled: 1,
    extra: 2,
  });
  expect(summaries.find((item) => item.habit.id === flexible.id)).toMatchObject(
    { count: 1, extra: 0 },
  );
  const past = await readWeeklyReviewData(
    database,
    '2026-10-12',
    'Europe/Rome',
  );
  expect(
    reviewHabitSummaries(
      past.habits,
      past.completions,
      '2026-10-12',
      'Europe/Rome',
    ),
  ).toEqual([]);
});
it('keeps current goal/project context separate from unsupported historical achievement claims', async () => {
  const goal = await createGoal(database, { title: 'Synthetic achieved now' });
  const project = await createProject(database, {
    title: 'Synthetic completed now',
    goalId: goal.id,
  });
  await setGoalStatus(database, goal.id, 'completed');
  await setProjectStatus(database, project.id, 'completed');
  const past = await readWeeklyReviewData(
    database,
    '2025-12-29',
    'Europe/Rome',
  );
  expect(past.goals[0]?.status).toBe('completed');
  expect(past.projects[0]?.status).toBe('completed');
  expect(past.tasks).toEqual([]);
  expect(past.goals[0]).not.toHaveProperty('achievedAt');
});
it('creates/edits one unique reflection per week across connections, preserves identity after reopen, and separates weeks', async () => {
  const other = new OrbitDatabase(database.name);
  try {
    await Promise.all([
      saveWeeklyReview(database, {
        weekStartDate: '2026-10-19',
        wins: 'First',
      }),
      saveWeeklyReview(other, {
        weekStartDate: '2026-10-19',
        nextFocus: 'Second',
      }),
    ]);
  } finally {
    other.close();
  }
  expect(await database.weeklyReviews.count()).toBe(1);
  const before = (await database.weeklyReviews.toArray())[0];
  const edited = await saveWeeklyReview(database, {
    weekStartDate: '2026-10-19',
    wins: 'Edited',
    challenges: undefined,
  });
  expect(edited.id).toBe(before?.id);
  expect(edited.createdAt).toBe(before?.createdAt);
  await saveWeeklyReview(database, {
    weekStartDate: '2026-10-12',
    challenges: 'Previous week',
  });
  database.close();
  await database.open();
  expect(
    (await readWeeklyReviewData(database, '2026-10-19', 'Europe/Rome')).review
      ?.wins,
  ).toBe('Edited');
  expect(
    (await readWeeklyReviewData(database, '2026-10-12', 'Europe/Rome')).review
      ?.challenges,
  ).toBe('Previous week');
  await expect(
    database.weeklyReviews.add({ ...edited, id: crypto.randomUUID() }),
  ).rejects.toThrow();
  await expect(
    saveWeeklyReview(database, { weekStartDate: '2026-10-26' }),
  ).rejects.toThrow('current week');
});
it('preserves existing notes on failure and never presents failed reads as an empty week', async () => {
  const saved = await saveWeeklyReview(database, {
    weekStartDate: '2026-10-19',
    wins: 'Keep this',
  });
  const fail = () => {
    throw new DOMException('Synthetic quota', 'QuotaExceededError');
  };
  database.weeklyReviews.hook('updating', fail);
  await expect(
    saveWeeklyReview(database, {
      weekStartDate: '2026-10-19',
      wins: 'Uncommitted',
    }),
  ).rejects.toThrow('Keep your notes');
  database.weeklyReviews.hook('updating').unsubscribe(fail);
  expect(await database.weeklyReviews.get(saved.id)).toEqual(saved);
  const spy = vi
    .spyOn(database.habits, 'toArray')
    .mockRejectedValue(new Error('Synthetic read failure'));
  await expect(
    readWeeklyReviewData(database, '2026-10-19', 'Europe/Rome'),
  ).rejects.toThrow('could not be loaded');
  spy.mockRestore();
});

it('rejects a stale reflection snapshot instead of overwriting notes from another tab, even in the same millisecond', async () => {
  const first = await saveWeeklyReview(database, {
    weekStartDate: '2026-10-19',
    wins: 'First version',
  });
  const latest = await saveWeeklyReview(database, {
    weekStartDate: '2026-10-19',
    wins: 'Other tab’s notes',
  });
  expect(latest.updatedAt).toBe(first.updatedAt);
  await expect(
    saveWeeklyReview(
      database,
      { weekStartDate: '2026-10-19', wins: 'Stale draft' },
      first,
    ),
  ).rejects.toThrow('notes changed');
  await expect(
    saveWeeklyReview(database, { weekStartDate: '2026-10-19' }, null),
  ).rejects.toThrow('notes changed');
  expect(await database.weeklyReviews.get(first.id)).toEqual(latest);
});
