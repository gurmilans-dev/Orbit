import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect } from './fixtures';
import { validateBackup } from '../../src/lib/backup-format';

export async function createEventThroughUI(
  page: Page,
  title: string,
  date = '2026-10-19',
  start = '09:00',
  endDate = date,
  end = '10:00',
) {
  const context = page.locator('.today-context');
  if ((await context.count()) && !((await context.getAttribute('open')) === ''))
    await context.locator(':scope > summary').click();
  await page
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await editor.getByLabel('Title', { exact: true }).fill(title);
  await editor.getByLabel('Start date', { exact: true }).fill(date);
  await editor.getByLabel('Start time', { exact: true }).fill(start);
  if (endDate !== date) {
    const otherDay = editor.getByRole('checkbox', {
      name: 'Ends on another day',
    });
    if (!(await otherDay.isChecked())) await otherDay.click();
    await editor.getByLabel('End date', { exact: true }).fill(endDate);
  }
  await editor.getByLabel('End time', { exact: true }).fill(end);
  await editor
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
}

export async function openEventAction(
  page: Page,
  title: string,
  action: 'Edit' | 'Delete',
) {
  await page
    .getByLabel(`Actions for appointment ${title}`, { exact: true })
    .first()
    .click();
  await page.getByRole('button', { name: action, exact: true }).click();
}

export async function downloadBackup(
  page: Page,
  exportLabel: 'Export backup' | 'Esporta backup' = 'Export backup',
) {
  await page.goto('/#/settings');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: exportLabel, exact: true }).click();
  const path = await (await downloading).path();
  if (!path) throw new Error('Missing synthetic backup download');
  const input: unknown = JSON.parse(await readFile(path, 'utf-8'));
  const today = await page.evaluate(() => {
    const date = new Date();
    return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  });
  return validateBackup(input, today);
}

export async function reviewBackup(page: Page, backup: unknown) {
  await page.goto('/#/settings');
  await page
    .getByLabel('Restore from a backup', { exact: true })
    .setInputFiles({
      name: 'synthetic-calendar-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup)),
    });
  return page.getByRole('dialog', { name: 'Replace local data?', exact: true });
}
