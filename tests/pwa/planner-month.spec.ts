import { expect, test } from '@playwright/test';
import { createEventThroughUI } from '../e2e/event-helpers';

test('cold offline root opens the preferred month view, resets the date and preserves local edits', async ({
  page,
  context,
  request,
}) => {
  await request.post('/__test/build', { data: 'a' });
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/settings');
  await expect(
    page.getByText('App ready for offline reopening', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('region', { name: 'Start page on this device' })
    .getByRole('radio', { name: 'Planner', exact: true })
    .check();
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await createEventThroughUI(
    page,
    'Synthetic offline month appointment',
    '2026-10-31',
  );
  await page.locator('.month-day[data-date="2026-10-31"]').click();
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await offline.goto('/');
  await expect(offline).toHaveURL(/#\/planner$/);
  await expect(
    offline.locator('.month-day[aria-pressed="true"]'),
  ).toHaveAttribute('data-date', '2026-10-19');
  const day = offline.locator('.month-day[data-date="2026-10-31"]');
  await expect(day).toHaveAttribute(
    'aria-description',
    /1 appointment, 0 open tasks/,
  );
  await day.click();
  await expect(
    offline.getByRole('link', { name: 'Synthetic offline month appointment' }),
  ).toBeVisible();
  await offline.getByRole('button', { name: 'Add task', exact: true }).click();
  const task = offline.getByRole('dialog', { name: 'Add task', exact: true });
  await expect(task.getByLabel('Scheduled date', { exact: true })).toHaveValue(
    '2026-10-31',
  );
  await task
    .getByLabel('Title', { exact: true })
    .fill('Synthetic offline month task');
  await task.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(task).not.toBeVisible();
  await expect(day).toHaveAttribute(
    'aria-description',
    /1 appointment, 1 open task/,
  );
  await offline.reload();
  await expect(
    offline.locator('.month-day[aria-pressed="true"]'),
  ).toHaveAttribute('data-date', '2026-10-19');
  await expect(day).toHaveAttribute(
    'aria-description',
    /1 appointment, 1 open task/,
  );
});
