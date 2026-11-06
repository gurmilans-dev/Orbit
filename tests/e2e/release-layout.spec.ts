import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import { expect, expectDialogFocus, test } from './fixtures';
import {
  createGoalThroughUI,
  createProjectThroughUI,
  addProjectTask,
} from './direction-helpers';
import { createHabitThroughUI } from './habit-helpers';
import {
  createRewardThroughUI,
  enjoyReward,
  rewardRow,
  writeReflection,
} from './release-helpers';

async function inspect(page: Page, info: TestInfo, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const scan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(scan.violations).toEqual([]);
  await page.screenshot({
    path: info.outputPath(`${name}.png`),
    fullPage: !(await page.getByRole('dialog').count()),
  });
}
const goalTitle =
  'Synthetic personal direction with a long name that wraps clearly without hiding meaningful context';
const projectTitle =
  'Synthetic supporting project with enough detail to exercise narrow screens and keyboard navigation';
const rewardTitle =
  'Synthetic personal celebration with a long title that should remain calm and readable on every screen';

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`release layouts, reward states, reflection dialogs and accessibility at ${width}px`, async ({
    page,
  }, info) => {
    test.setTimeout(180_000);
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/rewards');
    await expect(
      page.getByText('No active rewards.', { exact: false }),
    ).toBeVisible();
    await inspect(page, info, 'empty-rewards');
    await page.goto('/#/review');
    await expect(
      page.getByText('No reflection saved for this week.', { exact: false }),
    ).toBeVisible();
    await inspect(page, info, 'empty-review');
    const goal = await createGoalThroughUI(page, goalTitle);
    await page
      .getByRole('button', { name: 'Mark achieved', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Reopen', exact: true }),
    ).toBeVisible();
    await createProjectThroughUI(page, projectTitle);
    await addProjectTask(
      page,
      'Synthetic completed activity with a long descriptive name',
      '2026-10-19',
    );
    await page
      .getByRole('checkbox', {
        name: 'Complete Synthetic completed activity with a long descriptive name',
        exact: true,
      })
      .click();
    await expect(
      page.getByRole('checkbox', {
        name: 'Reopen Synthetic completed activity with a long descriptive name',
        exact: true,
      }),
    ).toBeChecked();
    await page
      .getByRole('button', { name: 'Mark completed', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Reopen', exact: true }),
    ).toBeVisible();
    await createHabitThroughUI(
      page,
      'Synthetic flexible personal routine with a long title',
      { kind: 'weekly_target', target: 4 },
    );
    await createRewardThroughUI(page, rewardTitle, 'goal_achieved', goalTitle);
    await createRewardThroughUI(
      page,
      'Synthetic enjoyed project celebration',
      'project_completed',
      projectTitle,
    );
    await enjoyReward(page, 'Synthetic enjoyed project celebration');
    await createRewardThroughUI(
      page,
      'Synthetic unused archived incentive',
      'habit_weekly',
      'Synthetic flexible personal routine with a long title',
    );
    await rewardRow(page, 'Synthetic unused archived incentive')
      .getByRole('button', { name: 'Archive', exact: true })
      .click();
    await page.getByRole('button', { name: 'Archived', exact: true }).click();
    await expect(
      rewardRow(page, 'Synthetic unused archived incentive'),
    ).toBeVisible();
    await page.goto('/#/review');
    await writeReflection(
      page,
      'Synthetic reflection about an ordinary meaningful week. '.repeat(8),
      'Leave open space for rest, family and a quiet walk. '.repeat(6),
    );
    for (const theme of ['Light', 'Dark']) {
      const suffix = theme.toLowerCase();
      await page.goto('/#/settings');
      await page.getByText(theme, { exact: true }).click();
      await page.goto('/#/rewards');
      await expect(rewardRow(page, rewardTitle)).toBeVisible();
      await inspect(page, info, `rewards-${suffix}`);
      for (const label of ['Available', 'Redeemed', 'Archived']) {
        await page.getByRole('button', { name: label, exact: true }).click();
        await inspect(page, info, `rewards-${label.toLowerCase()}-${suffix}`);
      }
      await rewardRow(page, 'Synthetic unused archived incentive')
        .getByRole('button', { name: 'Remove reward permanently', exact: true })
        .click();
      await inspect(page, info, `reward-delete-${suffix}`);
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page.getByRole('button', { name: 'Active', exact: true }).click();
      await rewardRow(page, rewardTitle)
        .getByRole('button', { name: 'Edit reward', exact: true })
        .click();
      const editor = page.getByRole('dialog', {
        name: 'Edit reward',
        exact: true,
      });
      await editor.getByLabel('Title', { exact: true }).fill('   ');
      await editor
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
      await expect(editor.getByRole('alert')).toContainText('Enter a title');
      await inspect(page, info, `reward-validation-${suffix}`);
      await editor.getByLabel('Title', { exact: true }).fill(rewardTitle);
      await editor.getByLabel('Condition type').selectOption('habit_weekly');
      await inspect(page, info, `reward-habit-editor-${suffix}`);
      await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
      await editor
        .getByRole('button', { name: 'Discard changes', exact: true })
        .click();
      await rewardRow(page, rewardTitle)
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
      await inspect(page, info, `reward-confirm-${suffix}`);
      await page.keyboard.press('Escape');
      await page.goto('/#/review');
      await expect(page.locator('.reflection-notes')).toContainText(
        'Synthetic reflection',
      );
      await inspect(page, info, `review-${suffix}`);
      await page
        .getByRole('button', { name: 'Edit reflection', exact: true })
        .click();
      const reflection = page.getByRole('dialog', {
        name: 'Weekly reflection',
        exact: true,
      });
      await expectDialogFocus(
        reflection,
        reflection.getByLabel('What went well?', { exact: true }),
      );
      await inspect(page, info, `reflection-editor-${suffix}`);
      if (width === 375) {
        for (let index = 0; index < 14; index++) {
          await page.keyboard.press('Tab');
          expect(
            await page.evaluate(
              () =>
                document.activeElement === document.body ||
                document.activeElement?.closest('dialog') !== null,
            ),
          ).toBe(true);
        }
      }
      await reflection
        .getByRole('button', { name: 'Save reflection', exact: true })
        .scrollIntoViewIfNeeded();
      const bounds = await reflection
        .getByRole('button', { name: 'Save reflection', exact: true })
        .boundingBox();
      expect(
        bounds && bounds.y >= 0 && bounds.y + bounds.height <= 900,
      ).toBeTruthy();
      await reflection
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      if (width === 320) {
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '200%';
        });
        await inspect(page, info, `review-enlarged-${suffix}`);
        await page.goto('/#/rewards');
        await inspect(page, info, `rewards-enlarged-${suffix}`);
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '';
        });
      }
      await page.goto(goal);
      await expect(
        page.getByRole('heading', { name: goalTitle, exact: true }),
      ).toBeVisible();
    }
  });
}
