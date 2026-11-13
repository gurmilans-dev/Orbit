import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { createEventThroughUI, openEventAction } from './event-helpers';
import { createHabitThroughUI } from './habit-helpers';

async function checkLayout(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}
for (const width of [320, 375, 768, 1024, 1440]) {
  for (const theme of ['Light', 'Dark']) {
    test(`Planner layouts and accessibility at ${width}px in ${theme.toLowerCase()}`, async ({
      page,
    }, testInfo) => {
      test.setTimeout(testInfo.project.name === 'webkit' ? 240_000 : 90_000);
      await page.setViewportSize({ width, height: 900 });
      await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
      await page.goto('/#/planner');
      await page.getByRole('button', { name: 'Add task', exact: true }).click();
      const task = page.getByRole('dialog', { name: 'Add task', exact: true });
      await task
        .getByLabel('Title', { exact: true })
        .fill(
          'Synthetic weekly activity with a long title that wraps on narrow screens',
        );
      await task.getByRole('button', { name: 'Add task', exact: true }).click();
      await expect(task).not.toBeVisible();
      await page.locator('.planner-unscheduled > summary').click();
      await page
        .getByRole('button', { name: 'Add unscheduled task', exact: true })
        .click();
      await task
        .getByLabel('Title', { exact: true })
        .fill('Synthetic flexible task without a scheduled date');
      await task.getByRole('button', { name: 'Add task', exact: true }).click();
      await expect(task).not.toBeVisible();
      await createHabitThroughUI(page, 'Synthetic morning routine');
      await createHabitThroughUI(page, 'Synthetic flexible weekly routine', {
        kind: 'weekly_target',
        target: 3,
      });
      await page.goto('/#/planner');
      await createEventThroughUI(
        page,
        'Synthetic cross-day commitment with enough context for a narrow agenda',
        '2026-10-18',
        '22:00',
        '2026-10-21',
        '00:00',
      );
      await createEventThroughUI(
        page,
        'Synthetic overlapping appointment',
        '2026-10-19',
        '09:00',
        '2026-10-19',
        '10:30',
      );
      await createEventThroughUI(
        page,
        'Synthetic second overlapping appointment',
        '2026-10-19',
        '09:30',
        '2026-10-19',
        '11:00',
      );
      await page.goto('/#/settings');
      await page.getByText(theme, { exact: true }).click();
      await page.goto('/#/planner');
      await expect(page.locator('.task-row')).toHaveCount(2);
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`planner-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      if (width === 320 && theme === 'Light') {
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '200%';
        });
        await checkLayout(page);
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '';
        });
      }
      await page
        .getByLabel(
          'Actions for Synthetic weekly activity with a long title that wraps on narrow screens',
          { exact: true },
        )
        .click();
      await page
        .getByRole('button', { name: 'Reschedule', exact: true })
        .click();
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`task-editor-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await page.keyboard.press('Escape');
      await openEventAction(page, 'Synthetic overlapping appointment', 'Edit');
      const eventEditor = page.getByRole('dialog', {
        name: 'Edit appointment',
      });
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`event-editor-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await eventEditor.getByLabel('Title', { exact: true }).fill('   ');
      await eventEditor.getByRole('button', { name: 'Save changes' }).click();
      await expect(eventEditor.getByRole('alert')).toContainText(
        'Enter a title',
      );
      await checkLayout(page);
      if (width === 375 && theme === 'Light') {
        for (let tab = 0; tab < 16; tab++) {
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
      await eventEditor
        .getByLabel('Title', { exact: true })
        .fill('Synthetic overlapping appointment');
      await eventEditor
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await openEventAction(
        page,
        'Synthetic overlapping appointment',
        'Delete',
      );
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`event-delete-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await page
        .getByRole('dialog', { name: 'Delete appointment?' })
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      const adding = page.getByRole('dialog', {
        name: 'Add appointment',
        exact: true,
      });
      await adding
        .getByLabel('Title', { exact: true })
        .fill('Synthetic DST layout');
      await adding.getByLabel('Start date', { exact: true }).fill('2026-03-29');
      await adding.getByLabel('Start time', { exact: true }).fill('02:30');
      await adding
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      await expect(adding.getByRole('alert')).toContainText('does not exist');
      await checkLayout(page);
      await adding.getByLabel('Start date', { exact: true }).fill('2026-10-25');
      await expect(adding.getByLabel('Start occurrence')).toBeVisible();
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(
          `event-clock-choice-${theme.toLowerCase()}.png`,
        ),
        fullPage: true,
      });
      await adding.getByLabel('Title', { exact: true }).focus();
      await page.keyboard.press('Escape');
      await expect(adding.getByText('Discard unsaved changes?')).toBeVisible();
      await adding.getByRole('button', { name: 'Discard changes' }).click();
      await page.goto('/#/today');
      await page.locator('.today-context > summary').click();
      await expect(page.locator('.event-row')).toHaveCount(3);
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(
          `today-appointments-${theme.toLowerCase()}.png`,
        ),
        fullPage: true,
      });
    });
  }
}
