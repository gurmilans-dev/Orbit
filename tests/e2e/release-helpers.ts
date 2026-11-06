import type { Page } from '@playwright/test';
import { expect, expectDialogFocus } from './fixtures';
import type { RewardCondition } from '../../src/types/domain';

export async function createRewardThroughUI(
  page: Page,
  title: string,
  kind: RewardCondition['kind'],
  sourceTitle: string,
  target = 4,
) {
  await page.goto('/#/rewards');
  await page
    .getByRole('button', { name: 'Create reward', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Create reward',
    exact: true,
  });
  await editor.getByLabel('Title', { exact: true }).fill(title);
  await editor.getByLabel('Condition type').selectOption(kind);
  const source = editor.getByLabel(
    kind === 'habit_weekly'
      ? 'Habit'
      : kind === 'goal_achieved'
        ? 'Goal'
        : 'Project',
    { exact: true },
  );
  const value = await source
    .getByRole('option')
    .filter({ hasText: sourceTitle })
    .getAttribute('value');
  if (!value) throw new Error('Missing synthetic source option');
  await source.selectOption(value);
  if (kind === 'habit_weekly')
    await editor.getByLabel('Days per week').selectOption(String(target));
  await editor
    .getByRole('button', { name: 'Create reward', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  return rewardRow(page, title);
}
export function rewardRow(page: Page, title: string) {
  return page
    .locator('.direction-row')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}
export async function enjoyReward(page: Page, title: string) {
  await rewardRow(page, title)
    .getByRole('button', { name: 'Mark as enjoyed', exact: true })
    .click();
  const confirm = page.getByRole('dialog', {
    name: 'Record reward as enjoyed?',
    exact: true,
  });
  await expectDialogFocus(
    confirm,
    confirm.getByRole('button', { name: 'Cancel', exact: true }),
  );
  await confirm
    .getByRole('button', { name: 'Mark as enjoyed', exact: true })
    .click();
  await expect(confirm).not.toBeVisible();
}
export async function writeReflection(
  page: Page,
  wins: string,
  nextFocus = '',
) {
  await page.getByRole('button', { name: /^(Write|Edit) reflection$/ }).click();
  const editor = page.getByRole('dialog', {
    name: 'Weekly reflection',
    exact: true,
  });
  await editor.getByLabel('What went well?', { exact: true }).fill(wins);
  await editor
    .getByLabel('What should I focus on next week?', { exact: true })
    .fill(nextFocus);
  await editor
    .getByRole('button', { name: 'Save reflection', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
}
