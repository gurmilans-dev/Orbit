import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';
import { createHabitThroughUI } from './habit-helpers';
import { createEventThroughUI } from './event-helpers';
import { validateBackup } from '../../src/lib/backup-format';
import {
  createRewardThroughUI,
  enjoyReward,
  writeReflection,
} from './release-helpers';
import { addTodayTask } from './task-helpers';

test('exports, confirms replacement, restores records and rejects malformed files safely', async ({
  page,
}) => {
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic backup task');
  await page
    .getByRole('button', {
      name: 'Add Synthetic backup task to favourites',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic backup task from favourites',
      exact: true,
    }),
  ).toBeVisible();
  await page.goto('/#/inbox');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic backup capture');
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await expect(page.locator('.inbox-item')).toContainText(
    'Synthetic backup capture',
  );
  await page.goto('/#/settings');
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Export backup', exact: true })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^orbit-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const path = await download.path();
  if (!path) throw new Error('Backup download was unavailable');
  const text = await readFile(path, 'utf-8');
  const input: unknown = JSON.parse(text);
  const backup = validateBackup(input);
  expect(backup.data.tasks).toHaveLength(1);
  expect(backup.data.inboxItems).toHaveLength(1);
  expect(backup.data.dailyPlans).toHaveLength(0);
  expect(backup.data.tasks[0]?.favorite).toBe(true);
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic later change');
  await expect(
    page.getByText('Synthetic later change', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/settings');
  const file = {
    name: 'synthetic-orbit-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  };
  await page
    .getByLabel('Restore from a backup', { exact: true })
    .setInputFiles(file);
  const confirmation = page.getByRole('dialog', {
    name: 'Replace local data?',
  });
  await expect(
    confirmation.getByRole('button', { name: 'Cancel' }),
  ).toBeFocused();
  await confirmation.getByRole('button', { name: 'Cancel' }).click();
  await page.goto('/#/today');
  await expect(
    page.getByText('Synthetic later change', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/settings');
  await page
    .getByLabel('Restore from a backup', { exact: true })
    .setInputFiles(file);
  await confirmation
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(confirmation).not.toBeVisible();
  await expect(
    page.getByText('Backup restored. Local data was replaced.', {
      exact: true,
    }),
  ).toBeVisible();
  await page.goto('/#/today');
  await expect(
    page.getByText('Synthetic later change', { exact: true }),
  ).not.toBeVisible();
  await expect(
    page.getByText('Synthetic backup task', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic backup task from favourites',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(
    page.getByText('Synthetic backup task', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/inbox');
  await expect(page.locator('.inbox-item')).toContainText(
    'Synthetic backup capture',
  );
  await page.goto('/#/settings');
  await page
    .getByLabel('Restore from a backup', { exact: true })
    .setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ broken'),
    });
  await expect(page.getByRole('alert')).toContainText('not valid JSON');
  await expect(confirmation).not.toBeVisible();
  await page.goto('/#/today');
  await expect(
    page.getByText('Synthetic backup task', { exact: true }),
  ).toBeVisible();
});

for (const version of [1, 2, 3, 4]) {
  test(`real schema v${version} records upgrade to v7 with relationships intact and support new habits and events`, async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    // A static same-origin document lets us create legacy data before any app code runs.
    await page.goto('/orbit.svg');
    await page.evaluate(
      async (schemaVersion) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.open('orbit', schemaVersion * 10); // Dexie uses native version multiples of ten.
          request.onupgradeneeded = () => {
            const database = request.result;
            for (const [name, indexes] of [
              ['goals', ['status', 'targetDate']],
              ['projects', ['goalId', 'status']],
              [
                'tasks',
                ['projectId', 'scheduledDate', 'dueDate', 'priority', 'status'],
              ],
              ['inboxItems', ['status', 'createdAt']],
            ] as const) {
              const store = database.createObjectStore(name, { keyPath: 'id' });
              for (const index of indexes) store.createIndex(index, index);
            }
            if (schemaVersion >= 2) {
              const store = database.createObjectStore('dailyPlans', {
                keyPath: 'date',
              });
              store.createIndex('taskIds', 'taskIds', { multiEntry: true });
            }
            if (schemaVersion >= 3) {
              const habits = database.createObjectStore('habits', {
                keyPath: 'id',
              });
              habits.createIndex('status', 'status');
              const completions = database.createObjectStore(
                'habitCompletions',
                { keyPath: 'id' },
              );
              completions.createIndex('habitId', 'habitId');
              completions.createIndex('date', 'date');
              completions.createIndex('[habitId+date]', ['habitId', 'date'], {
                unique: true,
              });
            }
            if (schemaVersion >= 4) {
              const events = database.createObjectStore('calendarEvents', {
                keyPath: 'id',
              });
              events.createIndex('endsAt', 'endsAt');
            }
          };
          request.onerror = () =>
            reject(request.error ?? new Error('Legacy database setup failed'));
          request.onsuccess = () => {
            const database = request.result;
            const transaction = database.transaction(
              Array.from(database.objectStoreNames),
              'readwrite',
            );
            const base = {
              createdAt: '2026-10-19T10:00:00.000Z',
              updatedAt: '2026-10-19T10:00:00.000Z',
            };
            transaction.objectStore('goals').add({
              ...base,
              id: '11111111-1111-4111-8111-111111111111',
              title: 'Synthetic legacy goal',
              status: 'active',
            });
            transaction.objectStore('projects').add({
              ...base,
              id: '22222222-2222-4222-8222-222222222222',
              goalId: '11111111-1111-4111-8111-111111111111',
              title: 'Synthetic legacy project',
              status: 'active',
            });
            transaction.objectStore('tasks').add({
              ...base,
              id: '33333333-3333-4333-8333-333333333333',
              projectId: '22222222-2222-4222-8222-222222222222',
              title: 'Synthetic legacy activity',
              description: 'Preserved legacy context',
              status: 'open',
              priority: 'high',
              scheduledDate: '2026-10-19',
              dueDate: '2026-10-25',
            });
            transaction.objectStore('inboxItems').add({
              ...base,
              id: '44444444-4444-4444-8444-444444444444',
              content: 'Synthetic legacy Inbox item',
              status: 'unprocessed',
            });
            if (schemaVersion >= 2)
              transaction.objectStore('dailyPlans').add({
                date: '2026-10-19',
                taskIds: ['33333333-3333-4333-8333-333333333333'],
                updatedAt: base.updatedAt,
              });
            if (schemaVersion >= 3) {
              transaction.objectStore('habits').add({
                ...base,
                id: '55555555-5555-4555-8555-555555555555',
                title: 'Synthetic legacy ritual',
                status: 'active',
                schedule: { kind: 'daily' },
              });
              transaction.objectStore('habitCompletions').add({
                id: '66666666-6666-4666-8666-666666666666',
                habitId: '55555555-5555-4555-8555-555555555555',
                date: '2026-10-18',
                completedAt: base.createdAt,
              });
            }
            if (schemaVersion >= 4)
              transaction.objectStore('calendarEvents').add({
                ...base,
                id: '77777777-7777-4777-8777-777777777777',
                title: 'Synthetic legacy appointment',
                startsAt: '2026-10-19T08:00:00.123Z',
                endsAt: '2026-10-19T09:00:00.456Z',
                timeZone: 'Europe/Rome',
              });
            transaction.oncomplete = () => {
              database.close();
              resolve();
            };
            transaction.onerror = () => {
              database.close();
              reject(
                transaction.error ?? new Error('Legacy data write failed'),
              );
            };
          };
        }),
      version,
    );
    await page.goto('/#/today');
    await expect(
      page.getByText('Synthetic legacy activity', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Preserved legacy context', { exact: true }),
    ).toBeVisible();
    await createHabitThroughUI(page, 'Synthetic migrated habit');
    await page
      .getByRole('checkbox', {
        name: 'Complete Synthetic migrated habit for 19 Oct 2026',
        exact: true,
      })
      .click();
    await expect(
      page.getByRole('checkbox', {
        name: 'Undo Synthetic migrated habit for 19 Oct 2026',
        exact: true,
      }),
    ).toBeChecked();
    await page.goto('/#/planner');
    await createEventThroughUI(page, 'Synthetic migrated appointment');
    await createRewardThroughUI(
      page,
      'Synthetic migrated reward',
      'habit_weekly',
      'Synthetic migrated habit',
      1,
    );
    await enjoyReward(page, 'Synthetic migrated reward');
    await page.goto('/#/review');
    await writeReflection(page, 'Synthetic migrated reflection');
    await page.goto('/#/settings');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export backup' }).click();
    const path = await (await downloadPromise).path();
    if (!path) throw new Error('Backup download missing');
    const input: unknown = JSON.parse(await readFile(path, 'utf-8'));
    const backup = validateBackup(input);
    expect(backup.data.goals).toHaveLength(1);
    expect(backup.data.projects).toHaveLength(1);
    expect(backup.data.tasks[0]?.projectId).toBe(backup.data.projects[0]?.id);
    expect(backup.data.projects[0]?.goalId).toBe(backup.data.goals[0]?.id);
    expect(backup.data.inboxItems[0]?.content).toBe(
      'Synthetic legacy Inbox item',
    );
    expect(backup.data.dailyPlans).toHaveLength(version >= 2 ? 1 : 0);
    expect(backup.data.habits).toHaveLength(version >= 3 ? 2 : 1);
    expect(backup.data.calendarEvents).toHaveLength(version >= 4 ? 2 : 1);
    expect(backup.data.rewards).toHaveLength(1);
    expect(backup.data.rewardRedemptions).toHaveLength(1);
    expect(backup.data.weeklyReviews).toHaveLength(1);
    if (version >= 4)
      expect(backup.data.calendarEvents).toContainEqual(
        expect.objectContaining({
          id: '77777777-7777-4777-8777-777777777777',
          startsAt: '2026-10-19T08:00:00.123Z',
          endsAt: '2026-10-19T09:00:00.456Z',
        }),
      );
    if (version >= 3) {
      expect(backup.data.habits).toContainEqual(
        expect.objectContaining({
          id: '55555555-5555-4555-8555-555555555555',
          title: 'Synthetic legacy ritual',
        }),
      );
      expect(backup.data.habitCompletions).toContainEqual({
        id: '66666666-6666-4666-8666-666666666666',
        habitId: '55555555-5555-4555-8555-555555555555',
        date: '2026-10-18',
        completedAt: '2026-10-19T10:00:00.000Z',
      });
    }
    expect(backup.data.habitCompletions).toHaveLength(version >= 3 ? 2 : 1);
  });
}
