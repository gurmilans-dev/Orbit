import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expect, expectDialogFocus, test } from './fixtures';
import { createHabitThroughUI, openHabitAction } from './habit-helpers';

async function checkLayout(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible())
    expect(
      await dialog.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`habit layouts, states and accessibility at ${width}px`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(testInfo.project.name === 'webkit' ? 240_000 : 90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    const weekdayTitle =
      'Synthetic weekday ritual with a longer title that wraps on narrow screens';
    await createHabitThroughUI(page, 'Synthetic daily ritual');
    await createHabitThroughUI(page, 'Synthetic weekly walk', {
      kind: 'weekly_target',
      target: 4,
    });
    await createHabitThroughUI(page, weekdayTitle, {
      kind: 'specific_weekdays',
      days: [1, 3, 5],
    });
    await page
      .getByRole('checkbox', {
        name: `Complete ${weekdayTitle} for 19 Oct 2026`,
        exact: true,
      })
      .click();
    await expect(
      page.getByRole('checkbox', {
        name: `Undo ${weekdayTitle} for 19 Oct 2026`,
        exact: true,
      }),
    ).toBeChecked();
    for (const theme of ['Light', 'Dark']) {
      const screenshot = async (name: string) =>
        page.screenshot({
          path: testInfo.outputPath(`${name}-${theme.toLowerCase()}.png`),
          fullPage: true,
        });
      await page.goto('/#/settings');
      await page.getByText(theme, { exact: true }).click();
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        theme.toLowerCase(),
      );
      await page.goto('/#/habits');
      await expect(page.locator('.habit-row')).toHaveCount(3);
      await checkLayout(page);
      await screenshot('habits');
      await page
        .getByRole('button', { name: 'Create habit', exact: true })
        .click();
      const create = page.getByRole('dialog', {
        name: 'Create habit',
        exact: true,
      });
      await checkLayout(page);
      await screenshot('create-daily');
      await create
        .getByLabel('Frequency', { exact: true })
        .selectOption('specific_weekdays');
      await create
        .getByRole('checkbox', { name: 'Monday', exact: true })
        .check();
      await checkLayout(page);
      await screenshot('create-weekdays');
      await create
        .getByRole('button', { name: 'Create habit', exact: true })
        .click();
      await expect(create.getByRole('alert')).toHaveText('Enter a title');
      await expect(create.getByRole('alert')).toBeFocused();
      await checkLayout(page);
      await screenshot('create-error');
      await create
        .getByLabel('Title', { exact: true })
        .fill('Synthetic unsaved ritual');
      await create
        .getByLabel('Frequency', { exact: true })
        .selectOption('weekly_target');
      await create
        .getByRole('spinbutton', { name: 'Days per week', exact: true })
        .fill('8');
      await create
        .getByRole('button', { name: 'Create habit', exact: true })
        .click();
      await expect(create.getByRole('alert')).toHaveText(
        'Choose a target from 1 to 7',
      );
      await checkLayout(page);
      await screenshot('create-weekly');
      await create.getByRole('button', { name: 'Cancel', exact: true }).click();
      await checkLayout(page);
      await create
        .getByRole('button', { name: 'Discard changes', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Create habit', exact: true }),
      ).toBeFocused();
      await openHabitAction(page, weekdayTitle, 'Edit');
      await checkLayout(page);
      await screenshot('edit');
      await page.keyboard.press('Escape');
      await openHabitAction(page, weekdayTitle, 'History');
      await checkLayout(page);
      await screenshot('history');
      await page.keyboard.press('Escape');
      await openHabitAction(page, 'Synthetic daily ritual', 'Archive');
      await page.getByRole('button', { name: 'Archived', exact: true }).click();
      await checkLayout(page);
      await screenshot('archive');
      await openHabitAction(
        page,
        'Synthetic daily ritual',
        'Delete permanently',
      );
      const confirm = page.getByRole('dialog', {
        name: 'Delete habit permanently?',
        exact: true,
      });
      await expectDialogFocus(
        confirm,
        confirm.getByRole('button', { name: 'Cancel', exact: true }),
      );
      await checkLayout(page);
      await screenshot('delete');
      await confirm
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await openHabitAction(page, 'Synthetic daily ritual', 'Restore habit');
      await page.goto('/#/today');
      const supporting = page.locator('.today-context');
      if ((await supporting.getAttribute('open')) !== '')
        await supporting.locator(':scope > summary').press('Enter');
      await expect(supporting).toHaveAttribute('open', '');
      await expect(
        page
          .getByRole('region', { name: 'Daily Rituals' })
          .locator('.habit-row'),
      ).toHaveCount(3);
      await checkLayout(page);
      await screenshot('rituals');
    }
    if (width === 320) {
      await page.goto('/#/habits');
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      await checkLayout(page);
      await page
        .getByRole('button', { name: 'Create habit', exact: true })
        .click();
      await page
        .getByLabel('Frequency', { exact: true })
        .selectOption('specific_weekdays');
      await checkLayout(page);
    }
  });
}
