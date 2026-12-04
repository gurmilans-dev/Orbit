import { expect, test, failStoreAdds } from './fixtures';
import {
  createGoalThroughUI,
  createProjectThroughUI,
  addProjectTask,
} from './direction-helpers';
import { createHabitThroughUI } from './habit-helpers';
import {
  createEventThroughUI,
  downloadBackup,
  reviewBackup,
} from './event-helpers';
import {
  createRewardThroughUI,
  enjoyReward,
  writeReflection,
} from './release-helpers';

test('all eleven collections recover atomically, validate new relationships and preserve supported Phase 4 backups', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goal = await createGoalThroughUI(
    page,
    'Synthetic complete recovery goal',
  );
  await createProjectThroughUI(page, 'Synthetic complete recovery project', {
    underGoal: true,
  });
  await addProjectTask(page, 'Synthetic complete recovery task', '2026-10-19');
  await page.goto('/#/today');
  await page
    .getByRole('button', {
      name: 'Add Synthetic complete recovery task to favourites',
      exact: true,
    })
    .click();
  await page.goto('/#/inbox');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic complete recovery capture');
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await createHabitThroughUI(page, 'Synthetic complete recovery ritual');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic complete recovery ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await page.goto('/#/planner');
  await createEventThroughUI(page, 'Synthetic complete recovery appointment');
  await page.goto(goal);
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Reopen', exact: true }),
  ).toBeVisible();
  await createRewardThroughUI(
    page,
    'Synthetic complete recovery reward',
    'goal_achieved',
    'Synthetic complete recovery goal',
  );
  await enjoyReward(page, 'Synthetic complete recovery reward');
  await page.goto('/#/review');
  await writeReflection(
    page,
    'Synthetic recovered reflection',
    'Keep some open space',
  );
  const original = await downloadBackup(page);
  expect(original.formatVersion).toBe(8);
  expect(original.schemaVersion).toBe(9);
  for (const records of Object.entries(original.data)
    .filter(([name]) => name !== 'dailyPlans')
    .map(([, records]) => records))
    expect(records).toHaveLength(1);
  await page.goto('/#/review');
  await writeReflection(page, 'Synthetic later change');
  let review = await reviewBackup(page, original);
  await expect(review).toContainText('Reward redemptions');
  await expect(review).toContainText('Weekly reviews');
  await review.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data.weeklyReviews[0]?.wins).toBe(
    'Synthetic later change',
  );
  review = await reviewBackup(page, original);
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  await page.reload();
  expect((await downloadBackup(page)).data).toEqual(original.data);
  const reward = original.data.rewards[0];
  const redemption = original.data.rewardRedemptions[0];
  const reflection = original.data.weeklyReviews[0];
  if (!reward || !redemption || !reflection)
    throw new Error('Missing synthetic recovery fixtures');
  for (const data of [
    {
      ...original.data,
      rewards: [
        {
          ...reward,
          condition: {
            kind: 'goal_achieved',
            sourceId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          },
        },
      ],
    },
    {
      ...original.data,
      rewardRedemptions: [
        redemption,
        { ...redemption, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' },
      ],
    },
    {
      ...original.data,
      weeklyReviews: [
        reflection,
        { ...reflection, id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' },
      ],
    },
    {
      ...original.data,
      weeklyReviews: [{ ...reflection, weekStartDate: '2026-10-20' }],
    },
  ]) {
    await reviewBackup(page, { ...original, data });
    await expect(page.getByRole('alert')).toContainText('Invalid Orbit backup');
    expect((await downloadBackup(page)).data).toEqual(original.data);
  }
  await failStoreAdds(page, 'weeklyReviews');
  await page.reload();
  review = await reviewBackup(page, {
    ...original,
    data: {
      ...original.data,
      tasks: original.data.tasks.map((item) => ({
        ...item,
        title: 'Uncommitted synthetic replacement',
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
    calendarEvents,
  } = {
    ...original.data,
    tasks: original.data.tasks.map((task) => {
      const legacy = { ...task };
      delete legacy.favorite;
      return legacy;
    }),
    calendarEvents: original.data.calendarEvents.map((event) => {
      const legacy = { ...event };
      delete legacy.meetingUrl;
      delete legacy.links;
      delete legacy.contacts;
      delete legacy.reminders;
      return legacy;
    }),
  };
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
  review = await reviewBackup(page, {
    ...original,
    formatVersion: 3,
    schemaVersion: 4,
    data,
  });
  await expect(review).toContainText(
    'Older backups without rewards, redemptions or weekly reflections clear those collections too.',
  );
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  expect((await downloadBackup(page)).data).toEqual({
    ...data,
    rewards: [],
    rewardRedemptions: [],
    weeklyReviews: [],
  });
});
