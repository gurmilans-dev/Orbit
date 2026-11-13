import { choosePlannerDate } from './planner-helpers';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { downloadBackup } from './event-helpers';

test('mobile shortcuts navigate directly and dialogs wait for an explicit field tap', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/today');
  const shortcuts = page.getByRole('navigation', { name: 'Quick access' });
  await expect(shortcuts.getByRole('link')).toHaveText([
    'Today',
    'Planner',
    'Inbox',
    'Habits',
    'Settings',
  ]);
  await expect(shortcuts.getByRole('button')).toHaveCount(0);
  await shortcuts.getByRole('link', { name: 'Inbox', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Inbox', exact: true }),
  ).toBeFocused();
  await shortcuts.getByRole('link', { name: 'Habits', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Habits', exact: true }),
  ).toBeFocused();
  await shortcuts.getByRole('link', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const task = page.getByRole('dialog', { name: 'Add task', exact: true });
  await expect(task.getByRole('heading')).toBeFocused();
  const title = task.getByRole('textbox', { name: 'Title', exact: true });
  await title.click();
  await expect(title).toBeFocused();
  await title.fill('Synthetic first tap task');
  await task.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(task).not.toBeVisible();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('button', { name: 'Capture', exact: true })
    .click();
  const capture = page.getByRole('dialog', {
    name: 'Capture to Inbox',
    exact: true,
  });
  await expect(capture.getByRole('heading')).toBeFocused();
  await capture.getByRole('textbox', { name: 'Capture a thought' }).click();
  await expect(capture.getByRole('textbox')).toBeFocused();
  await capture.getByRole('button', { name: 'Close dialog' }).click();
  await expect(capture).not.toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(
    task.getByRole('textbox', { name: 'Title', exact: true }),
  ).toBeFocused();
});

test('one date and a new start time save tomorrow at three with a matching end', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-10-25T12:00:00Z'));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/planner');
  await expect(
    page.getByRole('dialog', { name: 'Choose month and year', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await expect(editor.getByRole('heading')).toBeFocused();
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic tomorrow at three');
  await editor.getByLabel('Start date', { exact: true }).fill('2026-10-26');
  await editor.getByLabel('Start time', { exact: true }).fill('15:00');
  await expect(editor.getByLabel('End time', { exact: true })).toHaveValue(
    '16:00',
  );
  await expect(editor.getByLabel('End date', { exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 420 });
  await expect(
    editor.getByRole('button', { name: 'Add appointment', exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page
    .getByRole('button', { name: 'Choose month and year', exact: true })
    .click();
  const jump = page.getByRole('dialog', { name: 'Choose month and year' });
  await expect(jump.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(jump).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Choose month and year', exact: true }),
  ).toBeFocused();
  await choosePlannerDate(page, '2026-10-26');
  await expect(
    page.getByRole('link', {
      name: 'Synthetic tomorrow at three',
      exact: true,
    }),
  ).toBeVisible();
  const backup = await downloadBackup(page);
  expect(
    backup.data.calendarEvents.find(
      (event) => event.title === 'Synthetic tomorrow at three',
    ),
  ).toMatchObject({
    startsAt: '2026-10-26T14:00:00.000Z',
    endsAt: '2026-10-26T15:00:00.000Z',
  });
});

for (const theme of ['light', 'dark']) {
  test(`compact pages and Review dates reflow in Italian, ${theme} and enlarged text`, async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('orbit.language', 'it'),
    );
    await page.setViewportSize({ width: 320, height: 812 });
    for (const route of [
      'planner',
      'goals',
      'projects',
      'habits',
      'review',
      'rewards',
      'settings',
      'inbox',
    ]) {
      await page.goto(`/#/${route}`);
      await expect(page.locator('h1')).toBeVisible();
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(axe.violations).toEqual([]);
    }
    await page.goto('/#/review');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    await page
      .getByRole('button', { name: 'Scegli data', exact: true })
      .click();
    await expect(
      page.getByLabel('Settimana che contiene', { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByLabel('Settimana che contiene', { exact: true })
      .press('Escape');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '';
    });
    await page.setViewportSize({ width: 667, height: 375 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
