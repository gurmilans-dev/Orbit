import type { Page } from '@playwright/test';
import { expect } from './fixtures';

export interface TodayTaskDetails {
  scheduledDate?: string;
  dueDate?: string;
  priority?: 'none' | 'low' | 'medium' | 'high';
}

/** Opens Today's Add task dialog and fills the title plus any optional details. */
export async function openTodayTaskDialog(
  page: Page,
  title: string,
  details: TodayTaskDetails = {},
) {
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Add task', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Add task', exact: true });
  await dialog.getByLabel('Title', { exact: true }).fill(title);
  if (details.scheduledDate !== undefined)
    await dialog
      .getByLabel('Scheduled date', { exact: true })
      .fill(details.scheduledDate);
  if (details.dueDate !== undefined)
    await dialog.getByLabel('Due date', { exact: true }).fill(details.dueDate);
  if (details.priority)
    await dialog
      .getByLabel('Priority', { exact: true })
      .selectOption(details.priority);
  return dialog;
}

/** Adds a task through Today's dialog and waits until the save has closed it. */
export async function addTodayTask(
  page: Page,
  title: string,
  details: TodayTaskDetails = {},
) {
  const dialog = await openTodayTaskDialog(page, title, details);
  await dialog.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(dialog).not.toBeVisible();
}
