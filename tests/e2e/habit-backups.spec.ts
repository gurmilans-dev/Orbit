import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';
import { createHabitThroughUI, openHabitAction } from './habit-helpers';
import { validateBackup } from '../../src/lib/backup-format';

test('habit backups restore schedules, archive state and dated history; legacy restore and invalid relationships are explicit', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await createHabitThroughUI(page, 'Synthetic backed-up walk', {
    kind: 'weekly_target',
    target: 4,
  });
  await openHabitAction(page, 'Synthetic backed-up walk', 'History');
  const history = page.getByRole('dialog', {
    name: 'History: Synthetic backed-up walk',
    exact: true,
  });
  await history
    .getByRole('checkbox', {
      name: 'Complete Synthetic backed-up walk for 18 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic backed-up walk for 18 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await page.keyboard.press('Escape');
  await createHabitThroughUI(page, 'Synthetic archived backup ritual', {
    kind: 'specific_weekdays',
    days: [1, 3, 5],
  });
  await openHabitAction(page, 'Synthetic archived backup ritual', 'Archive');
  await page.goto('/#/settings');
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Export backup', exact: true })
    .click();
  const path = await (await downloadPromise).path();
  if (!path) throw new Error('Missing backup download');
  const text = await readFile(path, 'utf-8');
  const input: unknown = JSON.parse(text);
  const backup = validateBackup(input);
  expect(backup.formatVersion).toBe(7);
  expect(backup.schemaVersion).toBe(8);
  expect(backup.data.habits).toHaveLength(2);
  expect(backup.data.habitCompletions).toHaveLength(1);
  await createHabitThroughUI(page, 'Synthetic later habit');
  await page.goto('/#/settings');
  const upload = page.getByLabel('Restore from a backup', { exact: true });
  const choose = async (value: unknown) =>
    upload.setInputFiles({
      name: 'synthetic-habit-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    });
  await choose(backup);
  const review = page.getByRole('dialog', {
    name: 'Replace local data?',
    exact: true,
  });
  await expect(
    review.getByText('Habit completions', { exact: true }),
  ).toBeVisible();
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  await page.goto('/#/habits');
  await page.reload();
  await expect(
    page.getByText('Synthetic later habit', { exact: true }),
  ).not.toBeVisible();
  await expect(
    page.getByText('4 days per week · Not completed', { exact: true }),
  ).toBeVisible();
  await openHabitAction(page, 'Synthetic backed-up walk', 'History');
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic backed-up walk for 18 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await expect(
    page.getByText('Synthetic archived backup ritual', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/settings');
  const completion = backup.data.habitCompletions[0];
  if (!completion) throw new Error('Missing completion fixture');
  await choose({
    ...backup,
    data: {
      ...backup.data,
      habitCompletions: [
        { ...completion, habitId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
      ],
    },
  });
  await expect(page.getByRole('alert')).toContainText('existing habit');
  await expect(review).not.toBeVisible();
  await page.goto('/#/habits');
  await expect(
    page.getByText('Synthetic backed-up walk', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/settings');
  const data = {
    goals: backup.data.goals,
    projects: backup.data.projects,
    tasks: backup.data.tasks,
    inboxItems: backup.data.inboxItems,
    dailyPlans: backup.data.dailyPlans,
  };
  await choose({
    app: 'orbit',
    formatVersion: 1,
    schemaVersion: 2,
    exportedAt: backup.exportedAt,
    data,
  });
  await expect(review).toContainText(
    'Backups without habits also clear current habits and their history.',
  );
  await review.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.goto('/#/habits');
  await expect(
    page.getByText('Synthetic backed-up walk', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/settings');
  await choose({
    app: 'orbit',
    formatVersion: 1,
    schemaVersion: 2,
    exportedAt: backup.exportedAt,
    data,
  });
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
  await page.goto('/#/habits');
  await expect(page.locator('.habit-row')).toHaveCount(0);
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await expect(page.locator('.habit-row')).toHaveCount(0);
});
