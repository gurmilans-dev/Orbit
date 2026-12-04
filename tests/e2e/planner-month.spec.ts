import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { choosePlannerDate } from './planner-helpers';
import {
  createEventThroughUI,
  openEventAction,
  downloadBackup,
} from './event-helpers';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
});

test('month counts cover the full grid, separate open tasks, and refresh after edits and deletion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await createEventThroughUI(
    page,
    'Synthetic month-spanning event',
    '2026-10-30',
    '23:00',
    '2026-11-02',
    '00:00',
  );
  const day = (date: string) => page.locator(`.month-day[data-date="${date}"]`);
  await expect(day('2026-10-30')).toHaveAttribute(
    'aria-description',
    /1 appointment, 0 open tasks/,
  );
  await expect(day('2026-10-31')).toHaveAttribute(
    'aria-description',
    /1 appointment, 0 open tasks/,
  );
  await expect(day('2026-11-01')).toHaveAttribute(
    'aria-description',
    /1 appointment, 0 open tasks/,
  );
  await day('2026-10-31').click();
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const task = page.getByRole('dialog', { name: 'Add task', exact: true });
  await expect(task.getByLabel('Scheduled date', { exact: true })).toHaveValue(
    '2026-10-31',
  );
  await task.getByLabel('Title', { exact: true }).fill('Synthetic month task');
  await task.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(task).not.toBeVisible();
  await expect(day('2026-10-31')).toHaveAttribute(
    'aria-description',
    /1 appointment, 1 open task/,
  );
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic month task',
      exact: true,
    })
    .click();
  await expect(day('2026-10-31')).toHaveAttribute(
    'aria-description',
    /1 appointment, 0 open tasks/,
  );
  await day('2026-11-01').click();
  await expect(page.locator('#week-heading')).toContainText('November 2026');
  await expect(day('2026-11-02')).toHaveAttribute(
    'aria-description',
    /0 appointments, 0 open tasks/,
  );
  await expect(
    page.getByRole('link', { name: 'Synthetic month-spanning event' }),
  ).toBeVisible();
  await openEventAction(page, 'Synthetic month-spanning event', 'Edit');
  const editor = page.getByRole('dialog', { name: 'Edit appointment' });
  await expect(editor.getByLabel('Start date', { exact: true })).toHaveValue(
    '2026-10-30',
  );
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic renamed month event');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await openEventAction(page, 'Synthetic renamed month event', 'Delete');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Delete appointment', exact: true })
    .click();
  await expect(day('2026-11-01')).toHaveAttribute(
    'aria-description',
    /0 appointments, 0 open tasks/,
  );
  await expect(
    page.getByText('No appointments.', { exact: true }),
  ).toBeVisible();
  const backup = await downloadBackup(page);
  expect(backup.data.calendarEvents).toHaveLength(0);
  expect(backup.data.tasks).toHaveLength(1);
  expect(backup.data.tasks[0]?.status).toBe('completed');
});

test('view and date survive route changes, keyboard navigation and shorter months; reload starts today', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await choosePlannerDate(page, '2028-01-31');
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await page.getByRole('button', { name: 'Next month', exact: true }).click();
  const selected = () => page.locator('.month-day[aria-pressed="true"]');
  await expect(selected()).toHaveAttribute('data-date', '2028-02-29');
  await selected().focus();
  await page.keyboard.press('ArrowRight');
  await expect(selected()).toHaveAttribute('data-date', '2028-03-01');
  await expect(selected()).toBeFocused();
  await page.getByRole('button', { name: 'Agenda', exact: true }).click();
  await expect(
    page.locator('.week-days [aria-pressed="true"]'),
  ).toHaveAccessibleName(/1 March 2028/);
  await page.goto('/#/inbox');
  await page.goto('/#/planner');
  await expect(
    page.getByRole('button', { name: 'Agenda', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.locator('.week-days [aria-pressed="true"]'),
  ).toHaveAccessibleName(/1 March 2028/);
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await page.reload();
  await expect(selected()).toHaveAttribute('data-date', '2026-10-19');
  await page.getByRole('button', { name: 'Next month', exact: true }).click();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(selected()).toHaveAttribute('data-date', '2026-10-19');
});

test('optional start page affects the root only, preserves appointment deep links and handles denied writes', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#\/today$/);
  await page.goto('/#/settings');
  const preference = page.getByRole('region', {
    name: 'Start page on this device',
  });
  await preference.getByRole('radio', { name: 'Planner', exact: true }).check();
  await expect(preference).toContainText('Start page saved on this device.');
  await page.goto('/');
  await expect(page).toHaveURL(/#\/planner$/);
  await createEventThroughUI(page, 'Synthetic directly linked event');
  const id = await page
    .locator('.event-row')
    .first()
    .getAttribute('data-event-id');
  await page.goto('/#/today');
  await expect(page).toHaveURL(/#\/today$/);
  await page.goto(`/#/planner?event=${id}`);
  await expect(
    page.getByRole('dialog', {
      name: 'Appointment details',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('dialog', { name: 'Appointment details' }),
  ).toContainText('Synthetic directly linked event');
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await page.evaluate(() => {
    // Retain the native method and invoke it with its original Storage receiver below.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'orbit.planner-view' || key === 'orbit.start-page')
        throw new DOMException('Synthetic quota', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'View changed for this visit',
  );
  await page.goto('/#/settings');
  await preference.getByRole('radio', { name: 'Today', exact: true }).check();
  await expect(preference.getByRole('alert')).toContainText(
    'Start page changed for this visit',
  );
  await page.goto('/#/');
  await expect(page).toHaveURL(/#\/today$/);
  await page.goto('/#/planner');
  await expect(
    page.getByRole('button', { name: 'Month', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('another tab updates stored preferences without moving the active view or its date', async ({
  page,
  context,
}) => {
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await page.locator('.month-day[data-date="2026-10-31"]').click();
  const other = await context.newPage();
  await other.goto('/#/planner');
  await other.getByRole('button', { name: 'Agenda', exact: true }).click();
  await expect(page.locator('.month-day[aria-pressed="true"]')).toHaveAttribute(
    'data-date',
    '2026-10-31',
  );
  await page.goto('/#/inbox');
  await page.goto('/#/planner');
  await expect(
    page.getByRole('button', { name: 'Agenda', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.locator('.week-days [aria-pressed="true"]'),
  ).toHaveAccessibleName(/31 October 2026/);
  await other.close();
});

test('an appointment draft stays owned by its selected date while another tab updates the month', async ({
  page,
  context,
}) => {
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic stable month draft');
  const other = await context.newPage();
  await other.goto('/#/planner');
  await createEventThroughUI(other, 'Synthetic other-tab month appointment');
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic stable month draft',
  );
  await expect(editor.getByLabel('Start date', { exact: true })).toHaveValue(
    '2026-10-19',
  );
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(
    page.locator('.month-day[data-date="2026-10-19"]'),
  ).toHaveAttribute('aria-description', /2 appointments, 0 open tasks/);
  await other.close();
});

test('month and week navigation handle the first and last supported calendar dates', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await choosePlannerDate(page, '9999-12-31');
  await expect(page.locator('.week-agenda .planner-day')).toHaveCount(5);
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Next month', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText('No appointments.', { exact: true }),
  ).toBeVisible();
  await choosePlannerDate(page, '0001-01-01');
  await expect(
    page.getByRole('button', { name: 'Previous month', exact: true }),
  ).toBeDisabled();
  await expect(page.locator('.month-day[aria-pressed="true"]')).toHaveAttribute(
    'data-date',
    '0001-01-01',
  );
  await expect(
    page.getByText('No appointments.', { exact: true }),
  ).toBeVisible();
});

for (const width of [320, 360, 375, 390, 414, 768, 1024, 1440]) {
  test(`month reflow, touch targets and accessibility at ${width}px in both languages and themes`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/planner');
    await page.getByRole('button', { name: 'Month', exact: true }).click();
    await createEventThroughUI(page, 'Synthetic month layout appointment');
    for (const language of ['English', 'Italiano']) {
      await page.goto('/#/settings');
      await page.getByText(language, { exact: true }).click();
      await page.goto('/#/planner');
      if (width < 768) {
        const viewButtons = page.locator('.planner-view-switch button');
        await expect(viewButtons).toHaveCount(3);
        await page.evaluate(() => document.fonts.ready);
        const labelLines = await viewButtons.evaluateAll((buttons) =>
          buttons.map((button) => {
            const label = Array.from(button.childNodes).find(
              (node) =>
                node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
            );
            if (!label) return 0;
            const range = document.createRange();
            range.selectNodeContents(label);
            return range.getClientRects().length;
          }),
        );
        expect(labelLines, `${language} view labels fit on one line`).toEqual([
          1, 1, 1,
        ]);
        const browseRows = await page
          .locator('.planner-browse-controls button')
          .evaluateAll(
            (buttons) =>
              new Set(
                buttons.map((button) => {
                  const { top, height } = button.getBoundingClientRect();
                  return Math.round(top + height / 2);
                }),
              ).size,
          );
        expect(browseRows, 'View, search and import share a row').toBe(1);
        const undersized = await page
          .locator('.planner-command-bar button:visible')
          .evaluateAll((buttons) =>
            buttons
              .filter((button) => {
                const bounds = button.getBoundingClientRect();
                return bounds.width < 44 || bounds.height < 44;
              })
              .map(
                (button) =>
                  button.getAttribute('aria-label') ?? button.textContent,
              ),
          );
        expect(undersized, 'Planner controls have 44px touch targets').toEqual(
          [],
        );
      }
      for (const theme of ['light', 'dark']) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, theme);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        const cells = await page.locator('.month-day').evaluateAll((days) =>
          days.map((day) => ({
            width: day.getBoundingClientRect().width,
            height: day.getBoundingClientRect().height,
          })),
        );
        expect(
          cells.every((cell) => cell.width >= 44 && cell.height >= 44),
        ).toBe(true);
        expect(
          (
            await new AxeBuilder({ page })
              .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
              .analyze()
          ).violations,
        ).toEqual([]);
        await page.screenshot({
          path: testInfo.outputPath(`month-${language}-${theme}.png`),
          fullPage: true,
        });
      }
    }
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const selected = page.locator('.month-day[aria-pressed="true"]');
    await selected.focus();
    await page.keyboard.press('PageDown');
    await expect(selected).toHaveAttribute('data-date', '2026-11-19');
    await expect(selected).toBeFocused();
    await expect(selected).toBeInViewport({ ratio: 1 });
    const { scrollWidth, viewportWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
    }));
    expect(
      scrollWidth,
      'Planner reflows at 200% text size',
    ).toBeLessThanOrEqual(viewportWidth);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page
      .getByRole('button', { name: 'Scegli mese e anno', exact: true })
      .click();
    const jump = page.getByRole('dialog', { name: 'Scegli mese e anno' });
    if (width < 768) await expect(jump.getByRole('heading')).toBeFocused();
    await jump.getByLabel('Anno', { exact: true }).fill('0');
    await jump.getByRole('button', { name: 'Vai', exact: true }).click();
    await expect(jump.getByRole('alert')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: 'Scegli mese e anno', exact: true }),
    ).toBeFocused();
  });
}
