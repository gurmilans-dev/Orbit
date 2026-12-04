import { expect, test } from '@playwright/test';
import { openIcsImport } from '../e2e/ics-helpers';

test('a cold offline PWA imports a reviewed ICS file and preserves the appointment after reopening', async ({
  page,
  context,
  request,
}) => {
  await request.post('/__test/build', { data: 'a' });
  await page.goto('/#/settings');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  await page.close();
  await context.setOffline(true);
  const cold = await context.newPage();
  await cold.setViewportSize({ width: 375, height: 812 });
  await cold.goto('/#/planner');
  const dialog = await openIcsImport(cold);
  await dialog
    .getByRole('button', { name: 'Import selected (1)', exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(
    cold
      .getByRole('link', { name: 'Synthetic Teams interview', exact: true })
      .first(),
  ).toBeVisible();
  await cold
    .getByRole('link', { name: 'Synthetic Teams interview', exact: true })
    .first()
    .click();
  await expect(cold.getByRole('dialog')).toContainText('Synthetic Hall 17');
  await cold.getByRole('button', { name: 'Close', exact: true }).click();
  await cold.reload();
  const repeated = await openIcsImport(cold);
  await expect(repeated).toContainText(
    '0 available · 1 already present or repeated',
  );
  await expect(
    repeated.getByRole('button', { name: 'Import selected (0)' }),
  ).toBeDisabled();
  await repeated.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    cold.getByText('Saved locally', { exact: true }).first(),
  ).toBeVisible();
});
