import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures';
import { downloadBackup } from './event-helpers';
import { openIcsImport, syntheticIcs, syntheticIcsEvent } from './ics-helpers';

test('reviews an invitation before saving, imports meeting details and deduplicates after editing and reload', async ({
  page,
}) => {
  await page.goto('/#/planner');
  const source = syntheticIcs(
    `${syntheticIcsEvent()}\r\nBEGIN:VEVENT\r\nUID:synthetic-allday@example.test\r\nSUMMARY:Synthetic all-day\r\nDTSTART;VALUE=DATE:20261203\r\nDTEND;VALUE=DATE:20261204\r\nEND:VEVENT`,
  );
  const dialog = await openIcsImport(page, source);
  await expect(dialog).toContainText(
    '1 available · 0 already present or repeated · 1 unsupported',
  );
  await expect(
    dialog.getByRole('checkbox', { name: 'Synthetic all-day' }),
  ).toBeDisabled();
  await dialog
    .getByText('Notes, links and contacts', { exact: true })
    .first()
    .click();
  await expect(dialog).toContainText('organizer@example.test');
  await expect(dialog).toContainText('Synthetic Hall 17');
  await expect(dialog.locator('img')).toHaveCount(0);
  await expect(dialog.getByRole('link')).toHaveCount(0);
  await page.screenshot({
    path: test.info().outputPath('ics-desktop-preview.png'),
    fullPage: true,
  });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  let backup = await downloadBackup(page);
  expect(backup.data.calendarEvents).toHaveLength(0);
  await page.goto('/#/planner');
  const reviewed = await openIcsImport(page, source);
  await reviewed
    .getByRole('button', { name: 'Import selected (1)', exact: true })
    .click();
  await expect(reviewed).not.toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: '1 appointments imported.' }),
  ).toBeVisible();
  const title = page
    .getByRole('link', { name: 'Synthetic Teams interview', exact: true })
    .first();
  await title.click();
  const detail = page.getByRole('dialog', {
    name: 'Appointment details',
    exact: true,
  });
  await expect(
    detail.getByRole('link', { name: 'Join meeting', exact: true }),
  ).toHaveAttribute(
    'href',
    'https://teams.microsoft.com/l/meetup-join/synthetic',
  );
  await expect(detail).toContainText('15:00');
  await detail
    .getByRole('button', { name: 'Edit appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Edit appointment',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Edited synthetic appointment');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  // Saving intentionally returns to the existing detail URL; close it before reopening import.
  await detail.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(detail).not.toBeVisible();
  await page.reload();
  const duplicate = await openIcsImport(page, source);
  await expect(duplicate).toContainText(
    '0 available · 1 already present or repeated · 1 unsupported',
  );
  await expect(
    duplicate.getByRole('button', { name: 'Import selected (0)' }),
  ).toBeDisabled();
  await duplicate.getByRole('button', { name: 'Cancel', exact: true }).click();
  backup = await downloadBackup(page);
  expect(backup.data.calendarEvents).toHaveLength(1);
  expect(backup.data.calendarEvents[0]).toMatchObject({
    title: 'Edited synthetic appointment',
    startsAt: '2026-12-02T14:00:00.000Z',
    endsAt: '2026-12-02T15:00:00.000Z',
    location: 'Synthetic Hall 17',
    reminders: [],
  });
});

test('phone Italian dark import retains heading focus, keyboard selection and reflows at 320px with enlarged text', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.addInitScript(() => {
    localStorage.setItem('orbit.language', 'it');
    localStorage.setItem('orbit.theme', 'dark');
  });
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Importa .ics', exact: true }).click();
  const dialog = page.getByRole('dialog', {
    name: 'Importa appuntamenti',
    exact: true,
  });
  await expect(
    dialog.getByRole('heading', { name: 'Importa appuntamenti', exact: true }),
  ).toBeFocused();
  await dialog
    .getByLabel('File calendario (.ics)', { exact: false })
    .setInputFiles({
      name: 'synthetic.ics',
      mimeType: 'text/calendar',
      buffer: Buffer.from(syntheticIcs()),
    });
  const checkbox = dialog.getByRole('checkbox', {
    name: 'Synthetic Teams interview',
    exact: true,
  });
  await expect(checkbox).toBeEnabled();
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(
    dialog.getByRole('button', { name: 'Importa selezionati (0)' }),
  ).toBeDisabled();
  await page.keyboard.press('Space');
  await expect(
    dialog.getByRole('button', { name: 'Importa selezionati (1)' }),
  ).toBeEnabled();
  await page.screenshot({
    path: test.info().outputPath('ics-phone-italian-dark-normal.png'),
    fullPage: true,
  });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  expect(
    await dialog.evaluate(
      (element) => element.scrollWidth <= element.clientWidth + 1,
    ),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath('ics-phone-italian-dark.png'),
    fullPage: true,
  });
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Importa .ics', exact: true }),
  ).toBeFocused();
});

test('a failed batch retains the preview and selection and retries without partial records', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let failing = true;
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['add']>
    ) {
      if (failing && this.name === 'calendarEvents')
        throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
      return add.apply(this, args);
    };
    document.addEventListener('synthetic-allow-import', () => {
      failing = false;
    });
  });
  await page.goto('/#/planner');
  const dialog = await openIcsImport(
    page,
    syntheticIcs(
      `${syntheticIcsEvent()}\r\n${syntheticIcsEvent('Synthetic second meeting', 'synthetic-second@example.test')}`,
    ),
  );
  await dialog
    .getByRole('button', { name: 'Import selected (2)', exact: true })
    .click();
  await expect(dialog.getByRole('alert')).toContainText('Nothing was imported');
  await expect(
    dialog.getByRole('button', { name: 'Import selected (2)', exact: true }),
  ).toBeEnabled();
  await page.evaluate(() =>
    document.dispatchEvent(new Event('synthetic-allow-import')),
  );
  await dialog
    .getByRole('button', { name: 'Import selected (2)', exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  expect((await downloadBackup(page)).data.calendarEvents).toHaveLength(2);
});

test('large previews render progressively and invalid files have clear recovery', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Import .ics', exact: true }).click();
  const dialog = page.getByRole('dialog', {
    name: 'Import appointments',
    exact: true,
  });
  const input = dialog.getByLabel('Calendar file (.ics)', { exact: false });
  await input.setInputFiles({
    name: 'synthetic-broken.ics',
    mimeType: 'text/calendar',
    buffer: Buffer.from('not a calendar'),
  });
  await expect(dialog.getByRole('alert')).toContainText('Invalid calendar');
  await input.setInputFiles({
    name: 'synthetic-many.ics',
    mimeType: 'text/calendar',
    buffer: Buffer.from(
      syntheticIcs(
        Array.from({ length: 55 }, (_, index) =>
          syntheticIcsEvent(
            `Synthetic meeting ${index}`,
            `synthetic-${index}@example.test`,
          ),
        ).join('\r\n'),
      ),
    ),
  });
  await expect(dialog).toContainText('55 available');
  await expect(dialog.getByRole('checkbox')).toHaveCount(50);
  await dialog
    .getByRole('button', { name: 'Clear selection', exact: true })
    .click();
  await dialog
    .getByRole('button', { name: 'Show more appointments', exact: true })
    .click();
  await expect(dialog.getByRole('checkbox')).toHaveCount(55);
  await dialog
    .getByRole('checkbox', { name: 'Synthetic meeting 54', exact: true })
    .check();
  await dialog
    .getByRole('button', { name: 'Import selected (1)', exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  expect(
    (await downloadBackup(page)).data.calendarEvents.map(
      (event) => event.title,
    ),
  ).toEqual(['Synthetic meeting 54']);
});
