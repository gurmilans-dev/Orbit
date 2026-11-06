import { expect, test } from './fixtures';
import {
  addProjectTask,
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import {
  createEventThroughUI,
  downloadBackup,
  reviewBackup,
} from './event-helpers';
import { createHabitThroughUI } from './habit-helpers';

test('related direction exports/restores with all eight collections and both older supported formats remain safe', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goal = await createGoalThroughUI(
    page,
    'Synthetic recoverable direction',
    { horizon: 'long-term', targetDate: '2030-12-31' },
  );
  const project = await createProjectThroughUI(
    page,
    'Synthetic recoverable project',
    { underGoal: true },
  );
  await addProjectTask(
    page,
    'Synthetic recoverable linked activity',
    '2026-10-19',
  );
  await page.goto('/#/today');
  await page
    .getByRole('button', {
      name: 'Add Synthetic recoverable linked activity to favourites',
      exact: true,
    })
    .click();
  await page.goto('/#/inbox');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic recoverable thought');
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await createHabitThroughUI(page, 'Synthetic recoverable ritual');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic recoverable ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await page.goto('/#/planner');
  await createEventThroughUI(page, 'Synthetic recoverable appointment');
  await page.goto(goal);
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await page.goto(project);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  const original = await downloadBackup(page);
  for (const records of Object.entries(original.data)
    .filter(
      ([name]) =>
        ![
          'dailyPlans',
          'rewards',
          'rewardRedemptions',
          'weeklyReviews',
        ].includes(name),
    )
    .map(([, records]) => records))
    expect(records).toHaveLength(1);
  expect(original.data.dailyPlans).toHaveLength(0);
  expect(original.data.tasks[0]?.favorite).toBe(true);
  expect(original.formatVersion).toBe(7);
  expect(original.schemaVersion).toBe(8);
  await page.goto(project);
  await page
    .getByRole('button', { name: 'Delete project permanently', exact: true })
    .click();
  await page
    .getByRole('dialog', { name: 'Delete project permanently?' })
    .getByRole('button', { name: 'Delete project', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/projects$/);
  let review = await reviewBackup(page, original);
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  await page.reload();
  expect((await downloadBackup(page)).data).toEqual(original.data);
  await page.goto(project);
  await expect(page.locator('.direction-parent')).toContainText(
    'Synthetic recoverable direction',
  );
  await expect(page.locator('.page-description')).toHaveText('Archived');
  await expect(page.locator('.task-row')).toContainText(
    'Synthetic recoverable linked activity',
  );
  for (const data of [
    { ...original.data, goals: [] },
    { ...original.data, projects: [] },
    {
      ...original.data,
      goals: [...original.data.goals, ...original.data.goals],
    },
  ]) {
    await reviewBackup(page, { ...original, data });
    await expect(page.getByRole('alert')).toContainText('Invalid Orbit backup');
    await expect(review).not.toBeVisible();
    expect((await downloadBackup(page)).data).toEqual(original.data);
  }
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
