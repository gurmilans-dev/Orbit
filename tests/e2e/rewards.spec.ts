import { expect, test, failStoreAdds } from './fixtures';
import { createHabitThroughUI, openHabitAction } from './habit-helpers';
import {
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import {
  createRewardThroughUI,
  enjoyReward,
  rewardRow,
} from './release-helpers';
import { downloadBackup } from './event-helpers';

test('weekly rewards count distinct days, require confirmation and retain claims across corrections, reloads and a new week', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-25T10:00:00Z') });
  await createHabitThroughUI(page, 'Synthetic reward walks', {
    kind: 'weekly_target',
    target: 4,
  });
  await createRewardThroughUI(
    page,
    'Synthetic movie night',
    'habit_weekly',
    'Synthetic reward walks',
  );
  await expect(rewardRow(page, 'Synthetic movie night')).toContainText(
    '0 of 4 days',
  );
  await page.goto('/#/habits');
  await openHabitAction(page, 'Synthetic reward walks', 'History');
  const history = page.getByRole('dialog', {
    name: 'History: Synthetic reward walks',
    exact: true,
  });
  for (const date of [19, 20, 21, 25]) {
    await history
      .getByRole('checkbox', {
        name: `Complete Synthetic reward walks for ${date} Oct 2026`,
        exact: true,
      })
      .click();
    await expect(
      history.getByRole('checkbox', {
        name: `Undo Synthetic reward walks for ${date} Oct 2026`,
        exact: true,
      }),
    ).toBeChecked();
  }
  await page.keyboard.press('Escape');
  await page.goto('/#/rewards');
  await page.getByRole('button', { name: 'Available', exact: true }).click();
  const row = rewardRow(page, 'Synthetic movie night');
  await expect(row).toContainText('Available');
  await row
    .getByRole('button', { name: 'Mark as enjoyed', exact: true })
    .click();
  const confirm = page.getByRole('dialog', {
    name: 'Record reward as enjoyed?',
    exact: true,
  });
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data.rewardRedemptions).toHaveLength(0);
  await page.goto('/#/rewards');
  await enjoyReward(page, 'Synthetic movie night');
  await expect(
    row.getByRole('button', { name: 'Mark as enjoyed', exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Redeemed', exact: true }).click();
  await expect(row).toContainText('Week of 19 Oct 2026');
  await page.goto('/#/habits');
  await openHabitAction(page, 'Synthetic reward walks', 'History');
  await history
    .getByRole('checkbox', {
      name: 'Undo Synthetic reward walks for 25 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    history.getByRole('checkbox', {
      name: 'Complete Synthetic reward walks for 25 Oct 2026',
      exact: true,
    }),
  ).not.toBeChecked();
  await page.keyboard.press('Escape');
  await page.goto('/#/rewards');
  await page.getByRole('button', { name: 'Redeemed', exact: true }).click();
  await expect(row).toContainText('Synthetic reward walks');
  await page.clock.setSystemTime(new Date('2026-10-26T10:00:00Z'));
  await page.reload();
  await expect(row).toContainText('0 of 4 days');
  await row.getByRole('button', { name: 'Edit reward', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit reward', exact: true });
  await editor.getByLabel('Days per week').selectOption('1');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.goto('/#/habits');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic reward walks for 26 Oct 2026',
      exact: true,
    })
    .click();
  await page.goto('/#/rewards');
  await enjoyReward(page, 'Synthetic movie night');
  await page.getByRole('button', { name: 'Redeemed', exact: true }).click();
  await expect(page.locator('.direction-row')).toHaveCount(2);
  const backup = await downloadBackup(page);
  expect(
    backup.data.rewardRedemptions.map((item) => item.period).sort(),
  ).toEqual(['2026-10-19', '2026-10-26']);
  expect(backup.data.habitCompletions).toHaveLength(4);
});

test('goal/project rewards follow manual lifecycle, preserve snapshots on editing and make source deletion dependencies explicit', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goal = await createGoalThroughUI(page, 'Synthetic celebration goal');
  const project = await createProjectThroughUI(
    page,
    'Synthetic celebration project',
  );
  await createRewardThroughUI(
    page,
    'Synthetic goal treat',
    'goal_achieved',
    'Synthetic celebration goal',
  );
  await expect(rewardRow(page, 'Synthetic goal treat')).toContainText(
    'Waiting for your goal',
  );
  await page.goto(goal);
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Reopen', exact: true }),
  ).toBeVisible();
  await page.goto('/#/rewards');
  await enjoyReward(page, 'Synthetic goal treat');
  await page.goto(goal);
  await page.getByRole('button', { name: 'Reopen', exact: true }).click();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('button', { name: 'Delete goal permanently', exact: true })
    .click();
  const deletion = page.getByRole('dialog', {
    name: 'Delete goal permanently?',
    exact: true,
  });
  await expect(deletion).toContainText('Dependent rewards must be reassigned');
  await deletion
    .getByRole('button', { name: 'Delete goal', exact: true })
    .click();
  await expect(deletion.getByRole('alert')).toContainText(
    'depends on this item',
  );
  await deletion.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.goto('/#/rewards');
  await rewardRow(page, 'Synthetic goal treat')
    .getByRole('button', { name: 'Edit reward', exact: true })
    .click();
  const editor = page.getByRole('dialog', { name: 'Edit reward', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic revised treat');
  await editor.getByLabel('Condition type').selectOption('project_completed');
  const source = editor.getByLabel('Project', { exact: true });
  const value = await source
    .getByRole('option')
    .filter({ hasText: 'Synthetic celebration project' })
    .getAttribute('value');
  if (!value) throw new Error('Missing synthetic option');
  await source.selectOption(value);
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.goto(goal);
  await page
    .getByRole('button', { name: 'Delete goal permanently', exact: true })
    .click();
  await deletion
    .getByRole('button', { name: 'Delete goal', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/goals$/);
  await page.goto(project);
  await page
    .getByRole('button', { name: 'Mark completed', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Reopen', exact: true }),
  ).toBeVisible();
  await createRewardThroughUI(
    page,
    'Synthetic project meal',
    'project_completed',
    'Synthetic celebration project',
  );
  await enjoyReward(page, 'Synthetic project meal');
  await expect(rewardRow(page, 'Synthetic revised treat')).toContainText(
    'Enjoyed for this period',
  );
  await rewardRow(page, 'Synthetic revised treat')
    .getByRole('button', { name: 'Archive', exact: true })
    .click();
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await expect(rewardRow(page, 'Synthetic revised treat')).toContainText(
    'Redemption history is kept',
  );
  await rewardRow(page, 'Synthetic revised treat')
    .getByRole('button', { name: 'Restore reward', exact: true })
    .click();
  await page.getByRole('button', { name: 'Redeemed', exact: true }).click();
  await expect(rewardRow(page, 'Synthetic goal treat')).toContainText(
    'Synthetic celebration goal',
  );
  const data = (await downloadBackup(page)).data;
  expect(data.rewardRedemptions).toHaveLength(2);
  expect(data.goals).toHaveLength(0);
});

test('failed reward saves and redemptions retain input and allow retry without invented history', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goal = await createGoalThroughUI(page, 'Synthetic failure source');
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Reopen', exact: true }),
  ).toBeVisible();
  await failStoreAdds(page, 'rewardRedemptions');
  await page.reload();
  await createRewardThroughUI(
    page,
    'Synthetic retained reward',
    'goal_achieved',
    'Synthetic failure source',
  );
  await rewardRow(page, 'Synthetic retained reward')
    .getByRole('button', { name: 'Mark as enjoyed', exact: true })
    .click();
  const confirm = page.getByRole('dialog', {
    name: 'Record reward as enjoyed?',
    exact: true,
  });
  await confirm
    .getByRole('button', { name: 'Mark as enjoyed', exact: true })
    .click();
  await expect(confirm.getByRole('alert')).toContainText(
    'No redemption was saved',
  );
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data.rewardRedemptions).toHaveLength(0);
  // A new tab has no failure-injection wrapper, while sharing this isolated browser context's database.
  const clean = await page.context().newPage();
  await clean.goto('/#/rewards');
  await enjoyReward(clean, 'Synthetic retained reward');
  await clean.close();
  await failStoreAdds(page, 'rewards');
  await page.reload();
  await page.goto('/#/rewards');
  await page
    .getByRole('button', { name: 'Create reward', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Create reward',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic failed draft');
  await editor.getByLabel('Condition type').selectOption('goal_achieved');
  const source = editor.getByLabel('Goal', { exact: true });
  const value = await source
    .getByRole('option')
    .filter({ hasText: 'Synthetic failure source' })
    .getAttribute('value');
  if (!value) throw new Error('Missing synthetic source');
  await source.selectOption(value);
  await editor
    .getByRole('button', { name: 'Create reward', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('Keep your draft');
  await expect(editor.getByRole('alert')).toBeFocused();
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic failed draft',
  );
  await page.keyboard.press('Escape');
  await editor
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  const data = (await downloadBackup(page)).data;
  expect(data.rewards).toHaveLength(1);
  expect(data.rewardRedemptions).toHaveLength(1);
  expect(goal).toContain('#/goals/');
});
