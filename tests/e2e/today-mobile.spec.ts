import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { addTodayTask } from './task-helpers';

test('phone Today keeps tasks first and exposes search and dates on demand', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.setFixedTime(new Date('2026-10-23T09:00:00Z'));
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic proposal');
  await addTodayTask(page, 'Synthetic reading');
  const picker = page.getByRole('combobox', { name: 'Task views' });
  const search = page.getByRole('searchbox', {
    name: 'Search this collection',
  });
  const row = page
    .locator('.task-row')
    .filter({ hasText: 'Synthetic proposal' });
  await expect(picker).toHaveValue('day');
  await expect(search).not.toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Daily navigation' }),
  ).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Favourites', exact: true }),
  ).not.toBeVisible();
  await expect(page.locator('.today-context')).not.toHaveAttribute('open');

  await page
    .getByRole('button', { name: 'Search and date', exact: true })
    .click();
  await search.fill('proposal');
  await expect(page.locator('.task-row')).toHaveCount(1);
  await search.press('Escape');
  await expect(search).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Search and date', exact: true }),
  ).toBeFocused();
  await page
    .getByRole('button', { name: 'proposal Clear search', exact: true })
    .click();
  await expect(picker).toBeFocused();
  await expect(page.locator('.task-row')).toHaveCount(2);
  await row.getByRole('checkbox').click();
  await expect(row).not.toBeVisible();
  await expect(page.locator('.task-row').getByRole('checkbox')).toBeFocused();
  await page.locator('.task-row').getByRole('checkbox').click();
  await expect(picker).toBeFocused();
  await picker.selectOption('completed');
  await expect(page.locator('.task-row')).toHaveCount(2);
  await row.getByRole('checkbox').click();
  await expect(row).not.toBeVisible();

  await page
    .getByRole('button', { name: 'Search and date', exact: true })
    .click();
  await page.getByLabel('Plan for', { exact: true }).fill('2026-10-24');
  await page
    .getByRole('button', { name: 'Close search and date', exact: true })
    .click();
  await expect(picker).toHaveValue('day');
  await page
    .getByRole('button', { name: '24 Oct Return to today', exact: true })
    .click();
  await expect(picker).toBeFocused();
  await expect(row).toBeVisible();
  await page.reload();
  await expect(row).toBeVisible();
  await expect(search).not.toBeVisible();
});

test('phone Today supports Italian, themes, enlarged text and landscape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic readable phone task');
  await page.goto('/#/settings');
  await page.getByText('Italiano', { exact: true }).click();
  await page.goto('/#/today');
  await expect(
    page.getByRole('heading', { name: 'Attività', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Aggiungi attività', exact: true }),
  ).toBeVisible();
  for (const width of [320, 375, 600]) {
    await page.setViewportSize({ width, height: 812 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(axe.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 320, height: 812 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await page
    .getByRole('button', { name: 'Ricerca e data', exact: true })
    .click();
  await expect(
    page.getByRole('searchbox', { name: 'Cerca in questa raccolta' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '';
  });
  await page.setViewportSize({ width: 667, height: 375 });
  await expect(
    page.getByRole('combobox', { name: 'Viste delle attività' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
