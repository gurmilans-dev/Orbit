import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from './fixtures';
import { createGoalThroughUI } from './direction-helpers';

async function inspect(page: Page, info: TestInfo, name: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
  await page.screenshot({
    path: info.outputPath(`${name}.png`),
    fullPage: !(await page.getByRole('dialog').count()),
  });
}

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`reward/reflection persistence errors and empty states at ${width}px in both themes`, async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    await page.clock.setFixedTime(new Date('2026-10-19T10:00:00Z'));
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      // eslint-disable-next-line @typescript-eslint/unbound-method
      const add = IDBObjectStore.prototype.add;
      // eslint-disable-next-line @typescript-eslint/unbound-method
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.add = function (
        this: IDBObjectStore,
        value: unknown,
        key?: IDBValidKey,
      ) {
        if (
          this.name === 'rewards' &&
          sessionStorage.getItem('orbit.test-layout-error') === this.name
        )
          throw new DOMException(
            'Synthetic reward layout failure',
            'QuotaExceededError',
          );
        return add.call(this, value, key);
      };
      IDBObjectStore.prototype.put = function (
        this: IDBObjectStore,
        value: unknown,
        key?: IDBValidKey,
      ) {
        if (
          this.name === 'weeklyReviews' &&
          sessionStorage.getItem('orbit.test-layout-error') === this.name
        )
          throw new DOMException(
            'Synthetic reflection layout failure',
            'QuotaExceededError',
          );
        return put.call(this, value, key);
      };
    });
    await createGoalThroughUI(page, 'Synthetic error-layout source');
    for (const theme of ['Light', 'Dark']) {
      await page.goto('/#/settings');
      await page.getByText(theme, { exact: true }).click();
      await page.goto('/#/rewards');
      await expect(
        page.getByText('No active rewards.', { exact: false }),
      ).toBeVisible();
      await inspect(page, info, `empty-rewards-${theme.toLowerCase()}`);
      await page
        .getByRole('button', { name: 'Create reward', exact: true })
        .click();
      let editor = page.getByRole('dialog', {
        name: 'Create reward',
        exact: true,
      });
      await editor
        .getByLabel('Title', { exact: true })
        .fill('Synthetic retained reward with a long personal description');
      await editor
        .getByLabel('Description', { exact: true })
        .fill('Synthetic explanation of a personal celebration. '.repeat(5));
      await editor.getByLabel('Condition type').selectOption('goal_achieved');
      const source = editor.getByLabel('Goal', { exact: true });
      const sourceId = await source
        .getByRole('option')
        .nth(1)
        .getAttribute('value');
      if (!sourceId) throw new Error('Missing synthetic goal');
      await source.selectOption(sourceId);
      await page.evaluate(() =>
        sessionStorage.setItem('orbit.test-layout-error', 'rewards'),
      );
      await editor
        .getByRole('button', { name: 'Create reward', exact: true })
        .click();
      await expect(editor.getByRole('alert')).toContainText('Keep your draft');
      await expect(editor.getByRole('alert')).toBeFocused();
      await expect(editor.getByLabel('Title', { exact: true })).toHaveAttribute(
        'aria-invalid',
        'false',
      );
      await expect(
        editor.getByLabel('Description', { exact: true }),
      ).toHaveValue(
        'Synthetic explanation of a personal celebration. '.repeat(5),
      );
      await inspect(page, info, `reward-save-error-${theme.toLowerCase()}`);
      await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
      await editor
        .getByRole('button', { name: 'Discard changes', exact: true })
        .click();
      await page.goto('/#/review');
      await expect(
        page.getByText('No reflection saved for this week.', { exact: false }),
      ).toBeVisible();
      await inspect(page, info, `empty-review-${theme.toLowerCase()}`);
      await page
        .getByRole('button', { name: 'Write reflection', exact: true })
        .click();
      editor = page.getByRole('dialog', {
        name: 'Weekly reflection',
        exact: true,
      });
      await editor
        .getByLabel('What went well?', { exact: true })
        .fill(
          'Synthetic long reflection that remains safe when storage fails. '.repeat(
            8,
          ),
        );
      await page.evaluate(() =>
        sessionStorage.setItem('orbit.test-layout-error', 'weeklyReviews'),
      );
      await editor
        .getByRole('button', { name: 'Save reflection', exact: true })
        .click();
      await expect(editor.getByRole('alert')).toContainText('Keep your notes');
      await expect(editor.getByRole('alert')).toBeFocused();
      await expect(
        editor.getByLabel('What went well?', { exact: true }),
      ).toHaveValue(
        'Synthetic long reflection that remains safe when storage fails. '.repeat(
          8,
        ),
      );
      await inspect(page, info, `reflection-save-error-${theme.toLowerCase()}`);
      await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
      await editor
        .getByRole('button', { name: 'Discard changes', exact: true })
        .click();
      await page.evaluate(() =>
        sessionStorage.removeItem('orbit.test-layout-error'),
      );
    }
  });
}
