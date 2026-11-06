import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { createEventThroughUI, downloadBackup } from './event-helpers';
import { createGoalThroughUI } from './direction-helpers';

test('weekly calendar edits the existing appointment and day selection navigates to the actual agenda', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-21T10:15:00Z') });
  await page.goto('/#/planner');
  await createEventThroughUI(
    page,
    'Synthetic calendar appointment',
    '2026-10-21',
    '15:00',
    '2026-10-21',
    '16:00',
  );
  const original = (await downloadBackup(page)).data.calendarEvents[0];
  await page.goto('/#/planner');
  const calendar = page.getByRole('region', {
    name: 'Weekly calendar',
    exact: true,
  });
  const appointment = calendar.getByRole('button', {
    name: /^View appointment: Synthetic calendar appointment,/,
  });
  await appointment.focus();
  await page.keyboard.press('Enter');
  await page
    .getByRole('dialog', { name: 'Appointment details', exact: true })
    .getByRole('button', { name: 'Edit appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Edit appointment',
    exact: true,
  });
  await expect(editor.getByLabel('Title', { exact: true })).toBeFocused();
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic edited calendar appointment');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page
    .getByRole('dialog', { name: 'Appointment details', exact: true })
    .getByRole('button', { name: 'Close', exact: true })
    .click();
  await calendar
    .getByRole('button', { name: /^Wednesday.*21 October/ })
    .click();
  await expect(page.locator('#planner-day-2026-10-21')).toBeFocused();
  await expect(
    page.locator('#planner-day-2026-10-21 .event-row'),
  ).toContainText('Synthetic edited calendar appointment');
  await page.getByRole('button', { name: 'Agenda', exact: true }).click();
  await expect(calendar).toHaveCount(0);
  const saved = (await downloadBackup(page)).data.calendarEvents[0];
  expect(saved).toMatchObject({
    id: original?.id,
    title: 'Synthetic edited calendar appointment',
    startsAt: original?.startsAt,
    endsAt: original?.endsAt,
    timeZone: original?.timeZone,
  });
});

test('Today opens the next real appointment and the day switcher sets the creation date', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-21T10:15:00Z') });
  await page.goto('/#/today');
  await expect(page.locator('.today-context')).not.toHaveAttribute('open');
  await page.locator('.today-context > summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.today-context')).toHaveAttribute('open', '');
  await createEventThroughUI(
    page,
    'Synthetic next appointment',
    '2026-10-21',
    '13:00',
    '2026-10-21',
    '14:00',
  );
  await page
    .getByRole('button', { name: 'View appointment', exact: true })
    .click();
  const detail = page.getByRole('dialog', {
    name: 'Appointment details',
    exact: true,
  });
  await expect(detail).toContainText('Synthetic next appointment');
  await detail.getByRole('button', { name: 'Close', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Daily navigation', exact: true })
    .getByRole('button', { name: /^View day: .*22 October/ })
    .click();
  await expect(page.getByLabel('Plan for', { exact: true })).toHaveValue(
    '2026-10-22',
  );
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const taskEditor = page.getByRole('dialog', {
    name: 'Add task',
    exact: true,
  });
  await expect(
    taskEditor.getByLabel('Scheduled date', { exact: true }),
  ).toHaveValue('2026-10-22');
  await taskEditor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic selected-day task');
  await taskEditor
    .getByRole('button', { name: 'Add task', exact: true })
    .click();
  const backup = await downloadBackup(page);
  expect(backup.data.tasks[0]).toMatchObject({
    title: 'Synthetic selected-day task',
    scheduledDate: '2026-10-22',
  });
  expect(backup.data.calendarEvents).toHaveLength(1);
});

test('collection searches combine terms, preserve filters and never mutate the saved records', async ({
  page,
}) => {
  await createGoalThroughUI(page, 'Synthetic quiet morning');
  await createGoalThroughUI(page, 'Synthetic evening reading');
  await page.goto('/#/goals');
  const search = page.getByRole('searchbox', {
    name: 'Search this collection',
    exact: true,
  });
  await search.fill('morning quiet');
  await expect(page.locator('.direction-list > li')).toHaveCount(1);
  await expect(page.locator('.direction-list')).toContainText(
    'Synthetic quiet morning',
  );
  await search.fill('no matching record');
  await expect(page.getByRole('status')).toContainText('No matches');
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();
  await expect(search).toBeFocused();
  await expect(page.locator('.direction-list > li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await search.fill('morning');
  await expect(page.locator('.direction-list > li')).toHaveCount(0);
  const backup = await downloadBackup(page);
  expect(backup.data.goals).toHaveLength(2);
  expect(backup.data.goals.every((item) => item.status === 'active')).toBe(
    true,
  );
});

test('Italian phone workspaces reflow in both themes and retain labelled capture and date selection', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('orbit.language', 'it'));
  await page.clock.install({ time: new Date('2026-10-21T10:15:00Z') });
  await page.setViewportSize({ width: 320, height: 812 });
  for (const theme of ['light', 'dark']) {
    await page.goto('/#/settings');
    await page.evaluate((value) => {
      localStorage.setItem('orbit.theme', value);
      document.documentElement.dataset.theme = value;
    }, theme);
    for (const route of [
      'today',
      'planner',
      'habits',
      'inbox',
      'goals',
      'rewards',
      'review',
      'settings',
    ]) {
      await page.goto(`/#/${route}`);
      await expect(page.locator('html')).toHaveAttribute('lang', 'it');
      await expect(
        page.getByRole('status').filter({ hasText: /^Caricamento|^Lettura/ }),
      ).toHaveCount(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(
        (
          await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
            .analyze()
        ).violations,
      ).toEqual([]);
    }
    await page.goto('/#/today');
    await expect(page.locator('.today-context')).not.toHaveAttribute('open');
    await page.locator('.today-context > summary').press('Enter');
    await expect(page.locator('.today-context')).toHaveAttribute('open', '');
    await page
      .getByRole('button', { name: 'Ricerca e data', exact: true })
      .click();
    await expect(
      page.getByLabel('Pianifica per', { exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel('Pianifica per', { exact: true })).toHaveValue(
      '2026-10-21',
    );
    await expect(
      page
        .getByRole('navigation', { name: 'Accesso rapido' })
        .getByRole('link', { name: 'Inbox', exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('navigation', { name: 'Accesso rapido' })
        .getByRole('link', { name: 'Abitudini', exact: true }),
    ).toBeVisible();
  }
});
