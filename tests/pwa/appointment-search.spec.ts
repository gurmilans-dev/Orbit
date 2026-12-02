import { expect, test } from '@playwright/test';
import { createEventThroughUI } from '../e2e/event-helpers';
import { openAppointmentSearch } from '../e2e/appointment-search-helpers';

test('cold offline installed launches honor the start preference and search saved appointments without losing view or drafts on resume', async ({
  page,
  context,
  request,
}) => {
  await request.post('/__test/build', { data: 'a' });
  await context.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', {
      configurable: true,
      value: true,
    }),
  );
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/settings');
  // Standalone UI reports installation rather than the browser's readiness copy.
  // Await the actual active worker/precache before testing a cold offline launch.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page
    .getByRole('region', { name: 'Start page on this device' })
    .getByRole('radio', { name: 'Planner', exact: true })
    .check();
  await page.goto('/#/planner');
  await createEventThroughUI(
    page,
    'Synthetic offline searchable Caffè',
    '2028-02-29',
  );
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await page.close();
  await context.setOffline(true);
  const cold = await context.newPage();
  await cold.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await cold.goto('/#/today');
  await expect(cold).toHaveURL(/#\/planner$/);
  await expect(cold.locator('.month-calendar')).toBeVisible();
  await openAppointmentSearch(cold, 'caffe');
  await expect(cold.locator('.appointment-search .event-row')).toContainText(
    '2028',
  );
  await cold.getByRole('button', { name: 'Back to planner' }).click();
  await cold.getByRole('link', { name: 'Today', exact: true }).click();
  await cold.getByRole('button', { name: 'Add task', exact: true }).click();
  const editor = cold.getByRole('dialog', { name: 'Add task', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic offline resume draft');
  await cold.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic offline resume draft',
  );
  await expect(cold).toHaveURL(/#\/today$/);
  await cold.close();
  const marked = await context.newPage();
  await marked.goto('/?launch=pwa');
  await expect(marked).toHaveURL(/\/#\/planner$/);
  await openAppointmentSearch(marked, 'caffe');
  await expect(marked.locator('.appointment-search .event-row')).toHaveCount(1);
});
