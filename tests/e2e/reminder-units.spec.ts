import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { downloadBackup, reviewBackup } from './event-helpers';

test('reminder units persist canonically through create, edit, reload and legacy backup loading', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-10-25T12:00:00Z'));
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  let editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic unit reminders');
  await editor.getByText('Reminders', { exact: true }).click();
  for (let index = 0; index < 3; index++)
    await editor
      .getByRole('button', { name: 'Add reminder', exact: true })
      .click();
  await expect(
    editor.getByRole('button', { name: 'Add reminder', exact: true }),
  ).toBeDisabled();
  await expect(
    editor.getByLabel('Reminder timing').first().locator('option'),
  ).toHaveText([
    'At the start',
    '15 minutes before',
    '30 minutes before',
    '1 hour before',
    '1 day before',
    'Custom',
  ]);
  let first = editor.getByRole('group', { name: 'Reminders 1', exact: true });
  await first.getByLabel('Reminder timing').selectOption('custom');
  await first.getByLabel('Quantity').fill('2');
  await first.getByLabel('Time unit').selectOption('hours');
  await editor.getByLabel('Reminder timing').nth(1).selectOption('1440');
  await editor.getByLabel('Reminder timing').nth(2).selectOption('0');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  const original = (await downloadBackup(page)).data.calendarEvents[0]!;
  expect(original.reminders?.map((entry) => entry.minutesBefore)).toEqual([
    120, 1440, 0,
  ]);
  await page.goto(`/#/planner?event=${original.id}`);
  let detail = page.getByRole('dialog', {
    name: 'Appointment details',
    exact: true,
  });
  await expect(detail).toContainText('2 hours before');
  await expect(detail).toContainText('1 day before');
  await expect(detail).toContainText('At the start');
  await page.reload();
  await detail
    .getByRole('button', { name: 'Edit appointment', exact: true })
    .click();
  editor = page.getByRole('dialog', { name: 'Edit appointment', exact: true });
  await editor.getByText('Reminders (3)', { exact: true }).click();
  first = editor.getByRole('group', { name: 'Reminders 1', exact: true });
  await expect(first.getByLabel('Quantity')).toHaveValue('2');
  await expect(first.getByLabel('Time unit')).toHaveValue('hours');
  await first.getByLabel('Quantity').fill('3');
  const second = editor.getByRole('group', {
    name: 'Reminders 2',
    exact: true,
  });
  await second.getByLabel('Reminder timing').selectOption('custom');
  await second.getByLabel('Quantity').fill('2');
  await expect(second.getByLabel('Time unit')).toHaveValue('days');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(detail).toContainText('3 hours before');
  await expect(detail).toContainText('2 days before');
  await detail.getByRole('button', { name: 'Close', exact: true }).click();
  const backup = await downloadBackup(page);
  const saved = backup.data.calendarEvents[0]!;
  expect(saved.reminders?.map((entry) => entry.id)).toEqual(
    original.reminders?.map((entry) => entry.id),
  );
  expect(saved.reminders?.map((entry) => entry.minutesBefore)).toEqual([
    180, 2880, 0,
  ]);
  expect(saved.startsAt).toBe(original.startsAt);
  expect(saved.endsAt).toBe(original.endsAt);

  // Old minute-only records, including former presets, still open without rewriting.
  backup.data.calendarEvents[0] = {
    ...saved,
    reminders: [5, 10, 10080].map((minutesBefore, index) => ({
      id: saved.reminders![index]!.id,
      minutesBefore,
    })),
  };
  const restore = await reviewBackup(page, backup);
  await restore
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(restore).not.toBeVisible();
  await page.goto(`/#/planner?event=${saved.id}`);
  detail = page.getByRole('dialog', {
    name: 'Appointment details',
    exact: true,
  });
  await expect(detail).toContainText('5 minutes before');
  await expect(detail).toContainText('10 minutes before');
  await expect(detail).toContainText('7 days before');
  await detail
    .getByRole('button', { name: 'Edit appointment', exact: true })
    .click();
  await editor.getByText('Reminders (3)', { exact: true }).click();
  for (const [index, quantity] of ['5', '10', '7'].entries())
    await expect(editor.getByLabel('Quantity').nth(index)).toHaveValue(
      quantity,
    );
  for (const [index, unit] of ['minutes', 'minutes', 'days'].entries())
    await expect(editor.getByLabel('Time unit').nth(index)).toHaveValue(unit);
  await editor
    .getByRole('button', { name: 'Remove: Reminders 1', exact: true })
    .click();
  await expect(editor.getByLabel('Quantity').nth(0)).toHaveValue('10');
  await expect(editor.getByLabel('Quantity').nth(1)).toHaveValue('7');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await detail.getByRole('button', { name: 'Close', exact: true }).click();
  expect(
    (await downloadBackup(page)).data.calendarEvents[0]?.reminders,
  ).toEqual(backup.data.calendarEvents[0].reminders?.slice(1));
});

test('equivalent units, invalid custom values and seven-day limits cannot create invalid reminders', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog');
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic validation reminders');
  await editor.getByText('Reminders', { exact: true }).click();
  await editor
    .getByRole('button', { name: 'Add reminder', exact: true })
    .click();
  await editor
    .getByRole('button', { name: 'Add reminder', exact: true })
    .click();
  const first = editor.getByRole('group', { name: 'Reminders 1', exact: true });
  const second = editor.getByRole('group', {
    name: 'Reminders 2',
    exact: true,
  });
  await first.getByLabel('Reminder timing').selectOption('60');
  await second.getByLabel('Reminder timing').selectOption('custom');
  await second.getByLabel('Time unit').selectOption('minutes');
  await second.getByLabel('Quantity').fill('60');
  await expect(second.getByRole('alert')).toContainText('Equivalent amounts');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).toBeVisible();
  await second.getByLabel('Time unit').selectOption('hours');
  await second.getByLabel('Quantity').fill('1');
  await expect(second.getByRole('alert')).toContainText('Equivalent amounts');
  await second.getByLabel('Time unit').selectOption('minutes');
  for (const value of ['', '-1', '0', '1.5', '10081']) {
    await second.getByLabel('Quantity').fill(value);
    await expect(second.getByRole('alert')).toContainText('positive duration');
    await editor
      .getByRole('button', { name: 'Add appointment', exact: true })
      .click();
    await expect(editor).toBeVisible();
  }
  await second.getByLabel('Quantity').fill('8');
  await second.getByLabel('Time unit').selectOption('days');
  await expect(second.getByRole('alert')).toContainText('seven days');
  await second.getByLabel('Quantity').fill('7');
  await expect(second.getByRole('alert')).toHaveCount(0);
  await first.getByLabel('Reminder timing').selectOption('custom');
  await first.getByLabel('Time unit').selectOption('minutes');
  await first.getByLabel('Quantity').fill('10080');
  await expect(second.getByRole('alert')).toContainText('Equivalent amounts');
  await first.getByLabel('Time unit').selectOption('hours');
  await first.getByLabel('Quantity').fill('1.5');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  expect(
    (await downloadBackup(page)).data.calendarEvents[0]?.reminders?.map(
      (entry) => entry.minutesBefore,
    ),
  ).toEqual([90, 10080]);
});

test('Italian custom units retain the existing phone design, keyboard labels and accessible reflow', async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    localStorage.setItem('orbit.language', 'it');
    localStorage.setItem('orbit.theme', 'dark');
  });
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/#/planner');
  await page
    .getByRole('button', { name: 'Aggiungi appuntamento', exact: true })
    .click();
  const editor = page.getByRole('dialog');
  await editor
    .getByLabel('Titolo', { exact: true })
    .fill('Promemoria sintetico');
  await editor.getByText('Promemoria', { exact: true }).press('Enter');
  await editor
    .getByRole('button', { name: 'Aggiungi promemoria', exact: true })
    .click();
  const timing = editor.getByLabel('Anticipo del promemoria');
  await timing.selectOption('custom');
  await editor.getByLabel('Quantità').fill('2');
  await editor.getByLabel('Unità di tempo').selectOption('hours');
  await expect(
    editor.getByLabel('Unità di tempo').locator('option'),
  ).toHaveText(['Minuti', 'Ore', 'Giorni']);
  await editor.getByLabel('Quantità').focus();
  await page.keyboard.press('Tab');
  await expect(editor.getByLabel('Unità di tempo')).toBeFocused();
  const unitBounds = await editor.getByLabel('Unità di tempo').boundingBox();
  const footerBounds = await editor
    .locator('form > .dialog-actions')
    .boundingBox();
  expect(unitBounds).not.toBeNull();
  expect(footerBounds).not.toBeNull();
  expect(unitBounds!.y + unitBounds!.height).toBeLessThanOrEqual(
    footerBounds!.y,
  );
  await page.keyboard.press('Tab');
  const remove = editor.getByRole('button', {
    name: 'Rimuovi: Promemoria 1',
    exact: true,
  });
  await expect(remove).toBeFocused();
  const removeBounds = await remove.boundingBox();
  const nextFooterBounds = await editor
    .locator('form > .dialog-actions')
    .boundingBox();
  expect(removeBounds!.y + removeBounds!.height).toBeLessThanOrEqual(
    nextFooterBounds!.y,
  );
  await editor.getByLabel('Unità di tempo').focus();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('reminder-units-phone.png') });
  await editor
    .getByRole('button', { name: 'Aggiungi appuntamento', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
});
