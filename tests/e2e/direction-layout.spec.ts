import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import { expect, expectDialogFocus, test } from './fixtures';
import {
  addProjectTask,
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import { addTodayTask } from './task-helpers';

async function inspect(page: Page, info: TestInfo, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.screenshot({
    path: info.outputPath(`${name}.png`),
    fullPage: !(await page.getByRole('dialog').count()),
  });
}
const goalTitle =
  'Synthetic long-term direction with a meaningful personal intention and a long name that wraps comfortably on narrow screens';
const projectTitle =
  'Synthetic supporting project with a long descriptive title and clear practical next steps';
const taskTitle =
  'Synthetic project activity with enough detail to check readable wrapping and accessible actions';

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`Goals and Projects layouts, dialogs and accessibility at ${width}px`, async ({
    page,
  }, info) => {
    test.setTimeout(info.project.name === 'webkit' ? 300_000 : 180_000);
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    const goal = await createGoalThroughUI(page, goalTitle, {
      horizon: 'long-term',
      targetDate: '2030-12-31',
    });
    const project = await createProjectThroughUI(page, projectTitle, {
      underGoal: true,
    });
    await addProjectTask(page, taskTitle, '2026-10-19');
    await addProjectTask(page, 'Synthetic unscheduled project activity');
    await page
      .getByRole('checkbox', { name: `Complete ${taskTitle}`, exact: true })
      .click();
    await createProjectThroughUI(
      page,
      'Synthetic independent project for association',
    );
    await createGoalThroughUI(page, 'Synthetic small independent direction');
    await page.goto('/#/today');
    await addTodayTask(
      page,
      'Synthetic existing independent activity for association',
    );
    for (const theme of ['Light', 'Dark']) {
      const suffix = theme.toLowerCase();
      await page.goto('/#/settings');
      await page.getByText(theme, { exact: true }).click();
      await page.goto('/#/goals');
      await expect(
        page.getByRole('link', { name: goalTitle, exact: true }),
      ).toBeVisible();
      await inspect(page, info, `goals-${suffix}`);
      if (width === 320 && theme === 'Light') {
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '200%';
        });
        await inspect(page, info, 'goals-enlarged');
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '';
        });
      }
      await page
        .getByRole('button', { name: 'Create goal', exact: true })
        .click();
      const create = page.getByRole('dialog', {
        name: 'Create goal',
        exact: true,
      });
      await expectDialogFocus(
        create,
        create.getByLabel('Title', { exact: true }),
      );
      await create.getByLabel('Title', { exact: true }).fill('   ');
      await create
        .getByRole('button', { name: 'Create goal', exact: true })
        .click();
      await expect(create.getByRole('alert')).toContainText('Enter a title');
      await inspect(page, info, `goal-validation-${suffix}`);
      await create.getByRole('button', { name: 'Cancel', exact: true }).click();
      await create.getByRole('button', { name: 'Discard changes' }).click();
      await page.goto(goal);
      await expect(
        page.getByRole('heading', { level: 1, name: goalTitle, exact: true }),
      ).toBeVisible();
      await inspect(page, info, `goal-detail-${suffix}`);
      await page
        .getByRole('button', { name: 'Edit goal', exact: true })
        .click();
      const goalEditor = page.getByRole('dialog', {
        name: 'Edit goal',
        exact: true,
      });
      await inspect(page, info, `goal-editor-${suffix}`);
      if (width === 375 && theme === 'Light') {
        for (let step = 0; step < 16; step++) {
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
      await goalEditor
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page
        .getByRole('button', {
          name: 'Associate existing project',
          exact: true,
        })
        .click();
      await inspect(page, info, `project-association-${suffix}`);
      await page
        .getByRole('dialog', { name: 'Associate existing project' })
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page.goto('/#/projects');
      await expect(
        page.getByRole('link', { name: projectTitle, exact: true }),
      ).toBeVisible();
      await inspect(page, info, `projects-${suffix}`);
      await page.goto(project);
      await expect(page.locator('.task-row')).toHaveCount(2);
      await inspect(page, info, `project-detail-${suffix}`);
      await page
        .getByRole('button', { name: 'Edit project', exact: true })
        .click();
      const projectEditor = page.getByRole('dialog', {
        name: 'Edit project',
        exact: true,
      });
      await inspect(page, info, `project-editor-${suffix}`);
      await projectEditor
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Associate existing task', exact: true })
        .click();
      await inspect(page, info, `task-association-${suffix}`);
      await page
        .getByRole('dialog', { name: 'Associate existing task' })
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page.getByRole('button', { name: 'Add task', exact: true }).click();
      const taskEditor = page.getByRole('dialog', {
        name: 'Add task',
        exact: true,
      });
      await inspect(page, info, `project-task-editor-${suffix}`);
      await taskEditor
        .getByRole('button', { name: 'Add task', exact: true })
        .scrollIntoViewIfNeeded();
      const save = await taskEditor
        .getByRole('button', { name: 'Add task', exact: true })
        .boundingBox();
      expect(save && save.y >= 0 && save.y + save.height <= 900).toBeTruthy();
      await taskEditor
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page.getByRole('button', { name: 'Archive', exact: true }).click();
      await expect(page.locator('.page-description')).toHaveText('Archived');
      await page
        .getByRole('button', {
          name: 'Delete project permanently',
          exact: true,
        })
        .click();
      const projectDelete = page.getByRole('dialog', {
        name: 'Delete project permanently?',
      });
      await expectDialogFocus(
        projectDelete,
        projectDelete.getByRole('button', { name: 'Cancel', exact: true }),
      );
      await inspect(page, info, `project-delete-${suffix}`);
      await projectDelete
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Restore as active', exact: true })
        .click();
      await page.goto(goal);
      await page.getByRole('button', { name: 'Archive', exact: true }).click();
      await expect(page.locator('.page-description')).toHaveText('Archived');
      await page
        .getByRole('button', { name: 'Delete goal permanently', exact: true })
        .click();
      const goalDelete = page.getByRole('dialog', {
        name: 'Delete goal permanently?',
      });
      await inspect(page, info, `goal-delete-${suffix}`);
      await goalDelete
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Restore as active', exact: true })
        .click();
      await page.goto('/#/today');
      if (width < 768)
        await page
          .getByRole('combobox', { name: 'Task views' })
          .selectOption('completed');
      else
        await page
          .getByRole('button', { name: 'Completed', exact: true })
          .click();
      await expect(
        page.getByRole('link', {
          name: `Project: ${projectTitle}`,
          exact: true,
        }),
      ).toBeVisible();
      await inspect(page, info, `today-project-context-${suffix}`);
      await page.goto('/#/planner');
      await page
        .locator('.planner-day .task-group > summary')
        .filter({ hasText: 'Completed' })
        .click();
      await expect(
        page.getByRole('link', {
          name: `Project: ${projectTitle}`,
          exact: true,
        }),
      ).toBeVisible();
      await inspect(page, info, `planner-project-context-${suffix}`);
    }
  });
}
