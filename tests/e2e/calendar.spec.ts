import { expect, test, failStoreAdds } from './fixtures';
import {
  createEventThroughUI,
  downloadBackup,
  openEventAction,
  reviewBackup,
} from './event-helpers';

test('appointment CRUD shares one record between Today and Planner and preserves it through refresh', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/planner');
  await createEventThroughUI(page, 'Synthetic appointment');
  const initial = (await downloadBackup(page)).data.calendarEvents[0];
  expect(initial).toMatchObject({
    startsAt: '2026-10-19T07:00:00.000Z',
    endsAt: '2026-10-19T08:00:00.000Z',
    timeZone: 'Europe/Rome',
  });
  await page.goto('/#/today');
  await page.locator('.today-context > summary').click();
  await expect(page.locator('.event-row')).toContainText('09:00–10:00');
  await openEventAction(page, 'Synthetic appointment', 'Edit');
  const editor = page.getByRole('dialog', { name: 'Edit appointment' });
  await expect(editor.getByLabel('Title', { exact: true })).toBeFocused();
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic moved appointment');
  await editor.getByLabel('Start date', { exact: true }).fill('2026-10-20');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.event-row')).toHaveCount(0);
  await page.goto('/#/planner');
  const tuesday = page.getByRole('region', {
    name: /^Tuesday,?\s+20\s+October\s+2026$/,
    exact: true,
  });
  await expect(tuesday.locator('.event-row')).toContainText(
    'Synthetic moved appointment',
  );
  await page.reload();
  await expect(tuesday.locator('.event-row')).toBeVisible();
  const changed = (await downloadBackup(page)).data.calendarEvents[0];
  expect(changed?.id).toBe(initial?.id);
  expect(changed?.createdAt).toBe(initial?.createdAt);
  await page.goto('/#/planner');
  await openEventAction(page, 'Synthetic moved appointment', 'Delete');
  const confirm = page.getByRole('dialog', { name: 'Delete appointment?' });
  await expect(
    confirm.getByRole('button', { name: 'Cancel', exact: true }),
  ).toBeFocused();
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(tuesday.locator('.event-row')).toBeVisible();
  await openEventAction(page, 'Synthetic moved appointment', 'Delete');
  await confirm
    .getByRole('button', { name: 'Delete appointment', exact: true })
    .click();
  await expect(page.locator('.event-row')).toHaveCount(0);
  await page.reload();
  expect((await downloadBackup(page)).data.calendarEvents).toEqual([]);
});

test('cross-midnight, overlapping and cross-week events remain visible without phantom midnight entries', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/planner');
  await createEventThroughUI(
    page,
    'Synthetic long visit',
    '2026-10-18',
    '22:00',
    '2026-10-21',
    '00:00',
  );
  await createEventThroughUI(
    page,
    'Synthetic overlapping call',
    '2026-10-19',
    '09:00',
    '2026-10-19',
    '10:00',
  );
  await createEventThroughUI(
    page,
    'Synthetic overlapping class',
    '2026-10-19',
    '09:30',
    '2026-10-19',
    '11:00',
  );
  const monday = page.getByRole('region', {
    name: /^Monday,?\s+19\s+October\s+2026$/,
    exact: true,
  });
  const tuesday = page.getByRole('region', {
    name: /^Tuesday,?\s+20\s+October\s+2026$/,
    exact: true,
  });
  const wednesday = page.getByRole('region', {
    name: /^Wednesday,?\s+21\s+October\s+2026$/,
    exact: true,
  });
  await expect(monday.locator('.event-row .appointment-title')).toHaveText([
    'Synthetic long visit',
    'Synthetic overlapping call',
    'Synthetic overlapping class',
  ]);
  await expect(tuesday.locator('.event-row')).toHaveCount(1);
  await expect(wednesday.locator('.event-row')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Previous week', exact: true })
    .click();
  await expect(
    page
      .getByRole('region', {
        name: /^Sunday,?\s+18\s+October\s+2026$/,
        exact: true,
      })
      .locator('.event-row'),
  ).toHaveCount(1);
  await page.getByRole('button', { name: 'Next week', exact: true }).click();
  expect((await downloadBackup(page)).data.calendarEvents).toHaveLength(3);
});

test('invalid appointments keep input and dirty dialogs support keyboard dismissal and retry', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/planner');
  const add = page.getByRole('button', {
    name: 'Add appointment',
    exact: true,
  });
  await add.click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await editor.getByLabel('Title', { exact: true }).fill('   ');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('Enter a title');
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic invalid interval');
  await editor.getByLabel('End time', { exact: true }).fill('08:00');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('later than');
  await page.keyboard.press('Escape');
  await expect(editor.getByText('Discard unsaved changes?')).toBeVisible();
  await editor.getByRole('button', { name: 'Keep editing' }).click();
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic invalid interval',
  );
  await editor.getByLabel('End time', { exact: true }).fill('10:00');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(add).toBeFocused();
});

test('failed appointment creation retains input and never invents a saved record', async ({
  page,
}) => {
  await failStoreAdds(page, 'calendarEvents');
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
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
    .fill('Synthetic retained appointment');
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('could not');
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic retained appointment',
  );
  await expect(
    editor.getByRole('button', { name: 'Add appointment', exact: true }),
  ).toBeEnabled();
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor.getByRole('button', { name: 'Discard changes' }).click();
  expect((await downloadBackup(page)).data.calendarEvents).toEqual([]);
});

for (const zone of ['Europe/Rome', 'America/New_York']) {
  test.describe(`clock changes in ${zone}`, () => {
    test.use({ timezoneId: zone });
    test('rejects nonexistent times and requires an explicit repeated-time occurrence', async ({
      page,
    }) => {
      const rome = zone === 'Europe/Rome';
      await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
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
        .fill('Synthetic clock change');
      const setTime = async (date: string, start: string, end: string) => {
        await editor.getByLabel('Start date', { exact: true }).fill(date);
        await editor.getByLabel('Start time', { exact: true }).fill(start);
        await editor.getByLabel('End time', { exact: true }).fill(end);
      };
      await setTime(rome ? '2026-03-29' : '2026-03-08', '02:30', '04:00');
      await editor
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      await expect(editor.getByRole('alert')).toContainText('does not exist');
      await setTime(
        rome ? '2026-10-25' : '2026-11-01',
        rome ? '02:30' : '01:30',
        '03:30',
      );
      await editor
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      await expect(editor.getByRole('alert')).toContainText('occurs twice');
      await editor.getByLabel('Start occurrence').selectOption({
        label: rome
          ? 'Second occurrence (UTC+01:00)'
          : 'Second occurrence (UTC-05:00)',
      });
      await editor
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      await expect(editor).not.toBeVisible();
      const event = (await downloadBackup(page)).data.calendarEvents[0];
      expect(event?.startsAt).toBe(
        rome ? '2026-10-25T01:30:00.000Z' : '2026-11-01T06:30:00.000Z',
      );
      expect(event?.timeZone).toBe(zone);
    });
  });
}

test.describe('viewing imported instants in another timezone', () => {
  test.use({ timezoneId: 'America/New_York' });
  test('a title-only edit preserves Rome timestamps, origin timezone and precision', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    await page.goto('/#/settings');
    const backup = await downloadBackup(page);
    const event = {
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Synthetic Rome instant',
      startsAt: '2026-10-20T00:30:12.345Z',
      endsAt: '2026-10-20T01:30:34.567Z',
      timeZone: 'Europe/Rome',
      createdAt: '2026-10-18T10:00:00.000Z',
      updatedAt: '2026-10-18T10:00:00.000Z',
    };
    const review = await reviewBackup(page, {
      ...backup,
      data: { ...backup.data, calendarEvents: [event] },
    });
    await review
      .getByRole('button', { name: 'Replace local data', exact: true })
      .click();
    await expect(review).not.toBeVisible();
    await page.goto('/#/today');
    await page.locator('.today-context > summary').click();
    await expect(page.locator('.event-row')).toContainText('20:30:12–21:30:34');
    await openEventAction(page, event.title, 'Edit');
    const editor = page.getByRole('dialog', { name: 'Edit appointment' });
    await expect(editor.getByLabel('Start time', { exact: true })).toHaveValue(
      '20:30',
    );
    await editor
      .getByLabel('Title', { exact: true })
      .fill('Synthetic renamed Rome instant');
    await editor.getByRole('button', { name: 'Save changes' }).click();
    const saved = (await downloadBackup(page)).data.calendarEvents[0];
    expect(saved).toEqual({
      ...event,
      title: 'Synthetic renamed Rome instant',
      updatedAt: saved?.updatedAt,
    });
    expect(Date.parse(saved?.updatedAt ?? '')).toBeGreaterThan(
      Date.parse(event.updatedAt),
    );
  });
});

test('failed edits and deletion retain the saved event and permit a successful retry', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/planner');
  await createEventThroughUI(page, 'Synthetic failure-safe appointment');
  const original = (await downloadBackup(page)).data.calendarEvents;
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const put = IDBObjectStore.prototype.put;
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const remove = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (
        this.name === 'calendarEvents' &&
        sessionStorage.getItem('orbit.test-fail-events') === 'yes'
      )
        throw new DOMException(
          'Synthetic event write failure',
          'QuotaExceededError',
        );
      return put.call(this, value, key);
    };
    IDBObjectStore.prototype.delete = function (
      this: IDBObjectStore,
      key: IDBValidKey | IDBKeyRange,
    ) {
      if (
        this.name === 'calendarEvents' &&
        sessionStorage.getItem('orbit.test-fail-events') === 'yes'
      )
        throw new DOMException(
          'Synthetic event delete failure',
          'UnknownError',
        );
      return remove.call(this, key);
    };
  });
  await page.goto('/#/planner');
  await page.reload();
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-fail-events', 'yes'),
  );
  await openEventAction(page, 'Synthetic failure-safe appointment', 'Edit');
  const editor = page.getByRole('dialog', { name: 'Edit appointment' });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic retried appointment');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor.getByRole('alert')).toContainText(
    'previous details are unchanged',
  );
  await expect(editor.getByRole('alert')).toBeFocused();
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic retried appointment',
  );
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor.getByRole('button', { name: 'Discard changes' }).click();
  expect((await downloadBackup(page)).data.calendarEvents).toEqual(original);
  await page.goto('/#/planner');
  await openEventAction(page, 'Synthetic failure-safe appointment', 'Edit');
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic retried appointment');
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-fail-events'),
  );
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor).not.toBeVisible();
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-fail-events', 'yes'),
  );
  await openEventAction(page, 'Synthetic retried appointment', 'Delete');
  const deletion = page.getByRole('dialog', { name: 'Delete appointment?' });
  await deletion
    .getByRole('button', { name: 'Delete appointment', exact: true })
    .click();
  await expect(deletion.getByRole('alert')).toContainText(
    'could not be deleted',
  );
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-fail-events'),
  );
  await deletion
    .getByRole('button', { name: 'Delete appointment', exact: true })
    .click();
  await expect(deletion).not.toBeVisible();
  await expect(page.locator('.event-row')).toHaveCount(0);
});

test('Today and the current Planner day advance at midnight with correct event boundaries', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.clock.install({ time: new Date('2026-10-19T21:50:00Z') });
  await page.goto('/#/today');
  await page.locator('.today-context > summary').click();
  await createEventThroughUI(
    page,
    'Synthetic ending at midnight',
    '2026-10-19',
    '22:00',
    '2026-10-20',
    '00:00',
  );
  await createEventThroughUI(
    page,
    'Synthetic spanning midnight',
    '2026-10-19',
    '23:00',
    '2026-10-20',
    '01:00',
  );
  await createEventThroughUI(
    page,
    'Synthetic new day',
    '2026-10-20',
    '00:00',
    '2026-10-20',
    '02:00',
  );
  await expect(page.locator('.event-row .appointment-title')).toHaveText([
    'Synthetic ending at midnight',
    'Synthetic spanning midnight',
  ]);
  await page.clock.fastForward(601_000);
  await expect(page.locator('.event-row .appointment-title')).toHaveText([
    'Synthetic spanning midnight',
    'Synthetic new day',
  ]);
  await page.goto('/#/planner');
  await expect(
    page.getByRole('button', {
      name: /^Tuesday,?\s+20\s+October\s+2026$/,
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.planner-day:visible .event-row')).toHaveCount(2);
});

test('the essential mobile scheduling workflow works offline after the app has loaded', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/planner');
  await expect(
    page.getByRole('button', { name: 'Add appointment', exact: true }),
  ).toBeEnabled();
  await context.setOffline(true);
  await page
    .getByRole('button', {
      name: /^Tuesday,?\s+20\s+October\s+2026$/,
      exact: true,
    })
    .click();
  await createEventThroughUI(
    page,
    'Synthetic offline appointment',
    '2026-10-20',
    '09:00',
    '2026-10-20',
    '10:00',
  );
  await expect(page.locator('.planner-day:visible .event-row')).toContainText(
    'Synthetic offline appointment',
  );
  await openEventAction(page, 'Synthetic offline appointment', 'Edit');
  const editor = page.getByRole('dialog', { name: 'Edit appointment' });
  await editor.getByLabel('Start date', { exact: true }).fill('2026-10-19');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await page
    .getByRole('button', { name: 'Open navigation', exact: true })
    .click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Today', exact: true })
    .click();
  await expect(page.locator('.event-row')).toContainText(
    'Synthetic offline appointment',
  );
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('.event-row')).toContainText(
    'Synthetic offline appointment',
  );
});
