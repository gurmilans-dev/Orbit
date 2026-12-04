import { expect, test, failStoreAdds } from './fixtures';
import {
  createEventThroughUI,
  downloadBackup,
  reviewBackup,
} from './event-helpers';
import { createHabitThroughUI } from './habit-helpers';
import { addTodayTask } from './task-helpers';

test('eight-store backup roundtrip, failed replacement rollback and both older backup formats preserve explicit ownership', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/today');
  await page.locator('.today-context > summary').click();
  await addTodayTask(page, 'Synthetic event backup task');
  await page
    .getByRole('button', {
      name: 'Add Synthetic event backup task to favourites',
      exact: true,
    })
    .click();
  await page.goto('/#/inbox');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic event backup thought');
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await createHabitThroughUI(page, 'Synthetic event backup routine');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic event backup routine for 19 Oct 2026',
      exact: true,
    })
    .click();
  await page.goto('/#/planner');
  await createEventThroughUI(page, 'Synthetic backed-up appointment');
  const exported = await downloadBackup(page);
  const base = {
    createdAt: '2026-10-19T10:00:00.000Z',
    updatedAt: '2026-10-19T10:00:00.000Z',
  };
  const goalId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const projectId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const complete = {
    ...exported,
    data: {
      ...exported.data,
      goals: [
        {
          ...base,
          id: goalId,
          title: 'Synthetic calendar backup goal',
          status: 'active',
        },
      ],
      projects: [
        {
          ...base,
          id: projectId,
          title: 'Synthetic calendar backup project',
          status: 'active',
          goalId,
        },
      ],
      tasks: exported.data.tasks.map((task) => ({ ...task, projectId })),
      // A historical daily selection remains portable alongside independent favourites.
      dailyPlans: [
        {
          date: '2026-10-19',
          taskIds: exported.data.tasks.map((task) => task.id),
          updatedAt: base.updatedAt,
        },
      ],
    },
  };
  let review = await reviewBackup(page, complete);
  await expect(
    review.getByText('Calendar events', { exact: true }),
  ).toBeVisible();
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  await page.reload();
  const original = await downloadBackup(page);
  expect(original.formatVersion).toBe(8);
  expect(original.schemaVersion).toBe(9);
  expect(original.data).toEqual(complete.data);
  for (const records of Object.entries(original.data)
    .filter(
      ([name]) =>
        !['rewards', 'rewardRedemptions', 'weeklyReviews'].includes(name),
    )
    .map(([, records]) => records))
    expect(records).toHaveLength(1);
  await page.goto('/#/today');
  await page.locator('.today-context > summary').click();
  await expect(page.locator('.event-row')).toContainText(
    'Synthetic backed-up appointment',
  );
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic event backup task from favourites',
      exact: true,
    }),
  ).toBeVisible();
  // Make the final store insertion fail after earlier clears and inserts have run.
  await failStoreAdds(page, 'calendarEvents');
  await page.reload();
  review = await reviewBackup(page, {
    ...original,
    data: {
      ...original.data,
      tasks: original.data.tasks.map((task) => ({
        ...task,
        title: 'Synthetic replacement that must roll back',
      })),
    },
  });
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review.getByRole('alert')).toContainText(
    'previous local data was kept',
  );
  await review.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data).toEqual(original.data);
  const {
    goals,
    projects,
    tasks,
    inboxItems,
    dailyPlans,
    habits,
    habitCompletions,
  } = {
    ...original.data,
    tasks: original.data.tasks.map((task) => {
      const legacy = { ...task };
      delete legacy.favorite;
      return legacy;
    }),
  };
  // Format 2 contains habits but no calendar events. Cancel first, then deliberately replace.
  const phase3 = {
    ...original,
    formatVersion: 2,
    schemaVersion: 3,
    data: {
      goals,
      projects,
      tasks,
      inboxItems,
      dailyPlans,
      habits,
      habitCompletions,
    },
  };
  review = await reviewBackup(page, phase3);
  await expect(review).toContainText(
    'Backups without calendar events also clear current calendar events.',
  );
  await review.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data.calendarEvents).toHaveLength(1);
  review = await reviewBackup(page, phase3);
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  expect((await downloadBackup(page)).data).toEqual({
    ...phase3.data,
    calendarEvents: [],
    rewards: [],
    rewardRedemptions: [],
    weeklyReviews: [],
  });
  const phase2 = {
    ...original,
    formatVersion: 1,
    schemaVersion: 2,
    data: { goals, projects, tasks, inboxItems, dailyPlans },
  };
  review = await reviewBackup(page, phase2);
  await expect(review).toContainText(
    'Backups without habits also clear current habits and their history.',
  );
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  expect((await downloadBackup(page)).data).toEqual({
    ...phase2.data,
    habits: [],
    habitCompletions: [],
    calendarEvents: [],
    rewards: [],
    rewardRedemptions: [],
    weeklyReviews: [],
  });
});
