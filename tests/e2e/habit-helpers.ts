import type { Page } from '@playwright/test';
import { expect, expectDialogFocus } from './fixtures';
import type { HabitSchedule } from '../../src/types/domain';

export async function expandTodayContext(page: Page) {
  const context = page.locator('.today-context');
  await expect(context).toBeVisible();
  if ((await context.getAttribute('open')) !== '')
    await context.locator(':scope > summary').press('Enter');
  await expect(context).toHaveAttribute('open', '');
}

export async function createHabitThroughUI(
  page: Page,
  title: string,
  schedule: HabitSchedule = { kind: 'daily' },
) {
  await page.goto('/#/habits');
  await page.getByRole('button', { name: 'Create habit', exact: true }).click();
  const dialog = page.getByRole('dialog', {
    name: 'Create habit',
    exact: true,
  });
  await expectDialogFocus(dialog, dialog.getByLabel('Title', { exact: true }));
  await dialog.getByLabel('Title', { exact: true }).fill(title);
  await dialog
    .getByLabel('Frequency', { exact: true })
    .selectOption(schedule.kind);
  if (schedule.kind === 'specific_weekdays') {
    const names = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    for (const day of schedule.days) {
      const name = names[day - 1];
      if (!name) throw new Error('Invalid weekday fixture');
      await dialog.getByRole('checkbox', { name, exact: true }).check();
    }
  }
  if (schedule.kind === 'weekly_target')
    await dialog
      .getByRole('spinbutton', { name: 'Days per week', exact: true })
      .fill(String(schedule.target));
  await dialog
    .getByRole('button', { name: 'Create habit', exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
}

export async function openHabitAction(
  page: Page,
  title: string,
  action: string,
) {
  await page.getByLabel(`Actions for ${title}`, { exact: true }).click();
  await page.getByRole('button', { name: action, exact: true }).click();
}
