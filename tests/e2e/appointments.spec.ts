import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { downloadBackup, openEventAction, reviewBackup } from './event-helpers';

test('appointment resources, email drafts and reminders persist through details, edits, reload and backup restoration', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-21T10:15:00Z') });
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  const title = 'Synthetic meeting & planning?';
  await editor.getByLabel('Title', { exact: true }).fill(title);
  await expect(
    editor.getByRole('spinbutton', { name: 'Quantity' }),
  ).toHaveCount(0);
  await editor.getByText('Meeting and links', { exact: true }).click();
  await editor
    .getByLabel('Meeting link', { exact: true })
    .fill('https://example.test/meet?private=synthetic');
  await editor
    .getByRole('button', { name: 'Add resource', exact: true })
    .click();
  await editor.getByLabel('Label', { exact: true }).fill('Synthetic agenda');
  await editor
    .getByLabel('Link', { exact: true })
    .fill('https://example.test/agenda');
  await editor.getByText('Email contacts', { exact: true }).click();
  await editor
    .getByRole('button', { name: 'Add contact', exact: true })
    .click();
  await editor
    .getByLabel('Name (optional)', { exact: true })
    .fill('Synthetic contact');
  await editor
    .getByLabel('Email address', { exact: true })
    .fill('synthetic+planning@example.test');
  await editor.getByText('Reminders', { exact: true }).click();
  for (let i = 0; i < 3; i++)
    await editor
      .getByRole('button', { name: 'Add reminder', exact: true })
      .click();
  await expect(
    editor.getByRole('button', { name: 'Add reminder', exact: true }),
  ).toBeDisabled();
  await editor
    .getByRole('combobox', { name: 'Reminder timing' })
    .nth(2)
    .selectOption('0');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  const row = page.locator('.event-row').filter({ hasText: title }).first();
  await expect(
    row.getByRole('link', { name: 'Join meeting', exact: true }),
  ).toHaveAttribute('href', 'https://example.test/meet?private=synthetic');
  await expect(row.getByRole('link', { name: 'Synthetic agenda' })).toHaveCount(
    0,
  );
  await row.getByRole('link', { name: title, exact: true }).focus();
  await page.keyboard.press('Enter');
  const detail = page.getByRole('dialog', {
    name: 'Appointment details',
    exact: true,
  });
  await expect(
    detail.getByRole('link', { name: 'Synthetic agenda' }),
  ).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(
    detail.getByRole('link', { name: 'Write email', exact: true }),
  ).toHaveAttribute(
    'href',
    `mailto:synthetic%2Bplanning%40example.test?subject=${encodeURIComponent(title)}`,
  );
  await expect(detail).toContainText('At the start');
  await expect(detail).toContainText('Reminders appear inside Orbit');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await detail
    .getByRole('button', { name: 'Edit appointment', exact: true })
    .click();
  const edit = page.getByRole('dialog', {
    name: 'Edit appointment',
    exact: true,
  });
  await expect(edit.getByLabel('Title', { exact: true })).toBeFocused();
  await edit
    .getByLabel('Description', { exact: true })
    .fill('Synthetic changed notes');
  await edit.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(detail).toContainText('Synthetic changed notes');
  await detail.getByRole('button', { name: 'Close', exact: true }).click();
  const original = await downloadBackup(page);
  const event = original.data.calendarEvents[0]!;
  expect(event.reminders?.map((r) => r.minutesBefore)).toEqual([15, 60, 0]);
  expect(event.contacts?.[0]?.email).toBe('synthetic+planning@example.test');
  expect(JSON.stringify(original)).not.toMatch(
    /installationId|notification_deliveries|subscription|VAPID/,
  );
  await page.goto('/#/planner');
  await openEventAction(page, title, 'Edit');
  const remove = page.getByRole('dialog', {
    name: 'Edit appointment',
    exact: true,
  });
  await remove.getByText('Meeting and links (2)', { exact: true }).click();
  await remove.getByLabel('Meeting link', { exact: true }).fill('');
  await remove
    .getByRole('button', { name: 'Remove: Resources 1', exact: true })
    .click();
  await remove.getByText('Email contacts (1)', { exact: true }).click();
  await remove
    .getByRole('button', { name: 'Remove: Email contacts 1', exact: true })
    .click();
  await remove.getByText('Reminders (3)', { exact: true }).click();
  for (const index of [3, 2, 1])
    await remove
      .getByRole('button', { name: `Remove: Reminders ${index}`, exact: true })
      .click();
  await remove
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  const removed = (await downloadBackup(page)).data.calendarEvents[0]!;
  expect(removed.meetingUrl).toBeUndefined();
  expect(removed.links).toEqual([]);
  expect(removed.contacts).toEqual([]);
  expect(removed.reminders).toEqual([]);
  const restore = await reviewBackup(page, original);
  await restore
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(restore).not.toBeVisible();
  await page.reload();
  expect((await downloadBackup(page)).data.calendarEvents).toEqual(
    original.data.calendarEvents,
  );
  await page.goto(
    `/#/planner?event=${event.id}&account=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
  );
  await expect(
    page.getByRole('dialog', { name: 'Appointment details' }),
  ).toContainText('no longer available');
});

test('hostile links and duplicate offsets keep the editor and its entered values available for correction', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic validation');
  await editor.getByText('Meeting and links', { exact: true }).click();
  await editor
    .getByLabel('Meeting link', { exact: true })
    .fill('javascript:alert(1)');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('HTTP or HTTPS');
  await editor
    .getByLabel('Meeting link', { exact: true })
    .fill('https://user:password@example.test/');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('HTTP or HTTPS');
  await editor
    .getByLabel('Meeting link', { exact: true })
    .fill('https://example.test/safe');
  await editor.getByText('Reminders', { exact: true }).click();
  await editor
    .getByRole('button', { name: 'Add reminder', exact: true })
    .click();
  await editor
    .getByRole('button', { name: 'Add reminder', exact: true })
    .click();
  await editor
    .getByRole('combobox', { name: 'Reminder timing' })
    .nth(1)
    .selectOption('15');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(
    editor
      .getByRole('alert')
      .filter({ hasText: 'different reminder times' })
      .first(),
  ).toContainText('different reminder times');
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic validation',
  );
  await editor
    .getByRole('combobox', { name: 'Reminder timing' })
    .nth(1)
    .selectOption('custom');
  const customReminder = editor.getByRole('group', {
    name: 'Reminders 2',
    exact: true,
  });
  await customReminder.getByLabel('Time unit').selectOption('minutes');
  await customReminder.getByLabel('Quantity').fill('10080');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
});

test('Italian appointment fields and notification settings reflow and work from the keyboard on a phone', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('orbit.language', 'it'));
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Aggiungi appuntamento', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Aggiungi appuntamento',
    exact: true,
  });
  await editor.getByLabel('Titolo', { exact: true }).fill('Incontro sintetico');
  await editor.getByText('Riunione e link', { exact: true }).press('Enter');
  await editor
    .getByLabel('Link riunione', { exact: true })
    .fill('https://example.test/riunione');
  await editor.getByText('Contatti email', { exact: true }).press('Enter');
  await editor
    .getByRole('button', { name: 'Aggiungi contatto', exact: true })
    .click();
  await editor
    .getByLabel('Indirizzo email', { exact: true })
    .fill('sintetico@example.test');
  await editor.getByText('Promemoria', { exact: true }).press('Enter');
  await editor
    .getByRole('button', { name: 'Aggiungi promemoria', exact: true })
    .click();
  for (const theme of ['light', 'dark']) {
    await page.evaluate(
      (theme) => (document.documentElement.dataset.theme = theme),
      theme,
    );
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
  await page.screenshot({
    path: `test-results/phase8-editor-${test.info().project.name}.png`,
    fullPage: true,
  });
  await editor
    .getByRole('button', { name: 'Aggiungi appuntamento', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.goto('/#/settings');
  const notifications = page.getByRole('region', {
    name: 'Notifiche degli appuntamenti',
  });
  await expect(
    notifications.getByRole('button', {
      name: 'Attiva su questo dispositivo',
      exact: true,
    }),
  ).toBeDisabled();
  await expect(notifications).toContainText('account verificato');
  await expect(notifications).toContainText('Permesso del browser');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test('guest reminders work while open and are persistently deduplicated across tabs', async ({
  page,
  context,
}) => {
  await page.clock.install({ time: new Date('2026-10-21T08:00:00Z') });
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic internal reminder');
  await editor.getByLabel('Start time', { exact: true }).fill('11:00');
  await editor.getByLabel('End time', { exact: true }).fill('12:00');
  await editor.getByText('Reminders', { exact: true }).click();
  await editor
    .getByRole('button', { name: 'Add reminder', exact: true })
    .click();
  await editor
    .getByRole('combobox', { name: 'Reminder timing' })
    .selectOption('0');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  // Headless pages all count as active; model a background tab explicitly.
  // The clock belongs to the context and must not be installed again per tab.
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const sibling = await context.newPage();
  await sibling.goto('/#/today');
  await expect(
    sibling.getByRole('heading', { name: 'Tasks', exact: true }),
  ).toBeVisible();
  await sibling.bringToFront();
  await sibling.clock.pauseAt(new Date('2026-10-21T09:00:01Z'));
  await expect(sibling.locator('.notification-banner')).toContainText(
    'Synthetic internal reminder',
  );
  await sibling
    .locator('.notification-banner')
    .getByRole('button', { name: 'Dismiss' })
    .click();
  await page.bringToFront();
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(5000);
  await expect(page.locator('.notification-banner')).toHaveCount(0);
  await sibling.reload();
  await sibling.bringToFront();
  await sibling.clock.fastForward(10_000);
  await expect(sibling.locator('.notification-banner')).toHaveCount(0);
});
