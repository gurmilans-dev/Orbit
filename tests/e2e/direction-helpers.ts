import type { Page } from '@playwright/test';
import { expect } from './fixtures';

export async function createGoalThroughUI(
  page: Page,
  title: string,
  options: { horizon?: 'short-term' | 'long-term'; targetDate?: string } = {},
) {
  await page.goto('/#/goals');
  await page.getByRole('button', { name: 'Create goal', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Create goal', exact: true });
  await editor.getByLabel('Title', { exact: true }).fill(title);
  if (options.horizon)
    await editor.getByLabel('Time horizon').selectOption(options.horizon);
  if (options.targetDate)
    await editor.getByLabel('Target date').fill(options.targetDate);
  await editor
    .getByRole('button', { name: 'Create goal', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: title, exact: true }),
  ).toBeVisible();
  return page.url();
}

export async function createProjectThroughUI(
  page: Page,
  title: string,
  options: { goalTitle?: string; underGoal?: boolean } = {},
) {
  if (!options.underGoal) await page.goto('/#/projects');
  await page
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Create project',
    exact: true,
  });
  await editor.getByLabel('Title', { exact: true }).fill(title);
  if (options.goalTitle) {
    const option = editor
      .getByLabel('Goal', { exact: true })
      .getByRole('option')
      .filter({ hasText: options.goalTitle });
    const value = await option.getAttribute('value');
    if (!value) throw new Error('Missing synthetic goal option');
    await editor.getByLabel('Goal', { exact: true }).selectOption(value);
  }
  await editor
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: title, exact: true }),
  ).toBeVisible();
  return page.url();
}

export async function addProjectTask(page: Page, title: string, date?: string) {
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Add task', exact: true });
  await editor.getByLabel('Title', { exact: true }).fill(title);
  if (date)
    await editor.getByLabel('Scheduled date', { exact: true }).fill(date);
  await editor.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await expect(
    page.locator('.task-row').filter({ hasText: title }),
  ).toBeVisible();
}

export async function associateExisting(
  page: Page,
  kind: 'project' | 'task',
  title: string,
) {
  await page
    .getByRole('button', { name: `Associate existing ${kind}`, exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: `Associate existing ${kind}`,
    exact: true,
  });
  const select = editor.getByRole('combobox');
  const option = select.getByRole('option').filter({ hasText: title });
  const value = await option.getAttribute('value');
  if (!value) throw new Error('Missing synthetic association option');
  await select.selectOption(value);
  await editor
    .getByRole('button', { name: `Associate ${kind}`, exact: true })
    .click();
  await expect(editor).not.toBeVisible();
}
