import { test, expect } from './fixtures';
import {
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';

test.use({ timezoneId: 'Pacific/Apia' });

test('a stored civil target retains its date and weekday even when the local timezone skipped that day', async ({
  page,
}) => {
  await createGoalThroughUI(page, 'Synthetic skipped civil date', {
    targetDate: '2011-12-30',
  });
  await expect(
    page.getByText('No time horizon · Target 30 Dec 2011', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('No time horizon · Target 30 Dec 2011', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Edit goal', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Target date')).toHaveValue(
    '2011-12-30',
  );
});

test('a goal overview describes one supporting project in the singular', async ({
  page,
}) => {
  await createGoalThroughUI(page, 'Synthetic goal with one project');
  await createProjectThroughUI(page, 'Synthetic supporting project', {
    underGoal: true,
  });
  await page.goto('/#/goals');
  const row = page.locator('.direction-row').filter({
    has: page.getByRole('link', {
      name: 'Synthetic goal with one project',
      exact: true,
    }),
  });
  await expect(
    row.getByText('1 supporting project', { exact: true }),
  ).toBeVisible();
});
