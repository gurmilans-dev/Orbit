import { expect, test } from './fixtures';
import { createHabitThroughUI } from './habit-helpers';
import {
  addProjectTask,
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import { writeReflection } from './release-helpers';
import { downloadBackup } from './event-helpers';

test('Review uses actual completion times, honest direction context and separate editable reflections for each week', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-18T10:00:00Z') });
  const goal = await createGoalThroughUI(page, 'Synthetic current direction');
  const project = await createProjectThroughUI(
    page,
    'Synthetic review project',
    { underGoal: true },
  );
  await addProjectTask(
    page,
    'Synthetic previous-week accomplishment',
    '2030-01-01',
  );
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic previous-week accomplishment',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Reopen Synthetic previous-week accomplishment',
      exact: true,
    }),
  ).toBeChecked();
  await page.clock.setSystemTime(new Date('2026-10-19T10:00:00Z'));
  await page.reload();
  await addProjectTask(
    page,
    'Synthetic this-week accomplishment',
    '2026-09-01',
  );
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic this-week accomplishment',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Reopen Synthetic this-week accomplishment',
      exact: true,
    }),
  ).toBeChecked();
  await page
    .getByRole('button', { name: 'Mark completed', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Reopen', exact: true }),
  ).toBeVisible();
  await page.goto(goal);
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Reopen', exact: true }),
  ).toBeVisible();
  await createHabitThroughUI(page, 'Synthetic reflective walks', {
    kind: 'weekly_target',
    target: 4,
  });
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic reflective walks for 19 Oct 2026',
      exact: true,
    })
    .click();
  await page.goto('/#/review');
  await expect(
    page.getByRole('heading', { name: 'Completed tasks · 1', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Synthetic this-week accomplishment',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Synthetic previous-week accomplishment',
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page
      .locator('.direction-row')
      .filter({ hasText: 'Synthetic reflective walks' }),
  ).toContainText('1 day recorded · Current weekly target 4');
  await expect(
    page.getByText('Goal · Achieved now', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Project · Completed now', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Orbit has no achievement timestamps', { exact: false }),
  ).toBeVisible();
  await writeReflection(page, 'Synthetic quiet win', 'Make room for family');
  await page.reload();
  await expect(page.locator('.reflection-notes')).toContainText(
    'Synthetic quiet win',
  );
  await writeReflection(
    page,
    'Synthetic edited win',
    'A walk and an unhurried evening',
  );
  await page
    .getByRole('button', { name: 'Previous week', exact: true })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Synthetic previous-week accomplishment',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Synthetic this-week accomplishment',
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(page.locator('.reflection-notes')).toHaveCount(0);
  await writeReflection(page, 'Synthetic previous reflection');
  await page.getByRole('button', { name: 'Current week', exact: true }).click();
  await expect(page.locator('.reflection-notes')).toContainText(
    'Synthetic edited win',
  );
  await expect(
    page.getByRole('button', { name: 'Next week', exact: true }),
  ).toBeDisabled();
  const data = (await downloadBackup(page)).data;
  expect(data.weeklyReviews).toHaveLength(2);
  expect(data.tasks).toHaveLength(2);
  await page.goto(project);
  await page
    .getByRole('checkbox', {
      name: 'Reopen Synthetic this-week accomplishment',
      exact: true,
    })
    .click();
  await page.goto('/#/review');
  await expect(
    page.getByRole('heading', { name: 'Completed tasks · 0', exact: true }),
  ).toBeVisible();
});

test('reflection failures retain drafts, dirty dismissal is safe and the essential mobile review works offline after loading', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (
        this.name === 'weeklyReviews' &&
        sessionStorage.getItem('orbit.test-review-failure') === 'yes'
      )
        throw new DOMException('Synthetic review quota', 'QuotaExceededError');
      return put.call(this, value, key);
    };
  });
  await page.goto('/#/review');
  await expect(
    page.getByText('No completed tasks recorded in this week.', {
      exact: true,
    }),
  ).toBeVisible();
  await context.setOffline(true);
  await page
    .getByRole('button', { name: 'Write reflection', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Weekly reflection',
    exact: true,
  });
  await editor
    .getByLabel('What went well?', { exact: true })
    .fill('Synthetic retained offline reflection');
  await page.keyboard.press('Escape');
  await expect(editor).toContainText('Discard unsaved changes?');
  await editor
    .getByRole('button', { name: 'Keep editing', exact: true })
    .click();
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-review-failure', 'yes'),
  );
  await editor
    .getByRole('button', { name: 'Save reflection', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('Keep your notes');
  await expect(editor.getByRole('alert')).toBeFocused();
  await expect(
    editor.getByLabel('What went well?', { exact: true }),
  ).toHaveValue('Synthetic retained offline reflection');
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-review-failure'),
  );
  await editor
    .getByRole('button', { name: 'Save reflection', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(page.locator('.reflection-notes')).toContainText(
    'Synthetic retained offline reflection',
  );
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('.reflection-notes')).toContainText(
    'Synthetic retained offline reflection',
  );
  expect((await downloadBackup(page)).data.weeklyReviews).toHaveLength(1);
});

for (const zone of ['Europe/Rome', 'America/New_York']) {
  test.describe(`local review boundaries in ${zone}`, () => {
    test.use({ timezoneId: zone });
    test('a Sunday UTC completion belongs to Monday locally only when the zone says so', async ({
      page,
    }) => {
      await page.clock.install({ time: new Date('2026-03-29T22:30:00Z') });
      await createProjectThroughUI(page, 'Synthetic boundary project');
      await addProjectTask(page, 'Synthetic boundary accomplishment');
      await page
        .getByRole('checkbox', {
          name: 'Complete Synthetic boundary accomplishment',
          exact: true,
        })
        .click();
      await expect(
        page.getByRole('checkbox', {
          name: 'Reopen Synthetic boundary accomplishment',
          exact: true,
        }),
      ).toBeChecked();
      await page.goto('/#/review');
      await expect(
        page.getByRole('heading', { name: 'Completed tasks · 1', exact: true }),
      ).toBeVisible();
      await expect(
        page.getByLabel('Week containing', { exact: true }),
      ).toHaveValue(zone === 'Europe/Rome' ? '2026-03-30' : '2026-03-23');
      await page
        .getByRole('button', { name: 'Previous week', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { name: 'Completed tasks · 0', exact: true }),
      ).toBeVisible();
    });
  });
}
