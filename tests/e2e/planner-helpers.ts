import type { Page } from '@playwright/test';
import { expect } from './fixtures';

export async function choosePlannerDate(page: Page, date: string) {
  const switcher = page.locator('.planner-view-switch');
  const previous = await switcher.locator('[aria-pressed="true"]').innerText();
  await switcher.getByRole('button', { name: 'Month', exact: true }).click();
  await page
    .getByRole('button', { name: 'Choose month and year', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Choose month and year' });
  await dialog
    .getByLabel('Month', { exact: true })
    .selectOption(date.slice(5, 7));
  await dialog
    .getByLabel('Year', { exact: true })
    .fill(String(Number(date.slice(0, 4))));
  await dialog.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.locator(`.month-day[data-date="${date}"]`).click();
  if (previous.trim() !== 'Month')
    await switcher
      .getByRole('button', { name: previous.trim(), exact: true })
      .click();
}
