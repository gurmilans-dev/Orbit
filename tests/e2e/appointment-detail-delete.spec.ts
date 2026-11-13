import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { downloadBackup } from './event-helpers';

for (const variant of [
  { width: 375, language: 'it', theme: 'dark' },
  { width: 1440, language: 'en', theme: 'light' },
]) {
  test(`Calendar appointment details allow safe deletion at ${variant.width}px in ${variant.language}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: variant.width, height: 900 });
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    await page.addInitScript(({ language, theme }) => {
      localStorage.setItem('orbit.language', language);
      localStorage.setItem('orbit.theme', theme);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      const remove = IDBObjectStore.prototype.delete;
      IDBObjectStore.prototype.delete = function (
        this: IDBObjectStore,
        key: IDBValidKey | IDBKeyRange,
      ) {
        if (
          this.name === 'calendarEvents' &&
          sessionStorage.getItem('orbit.test-fail-appointment-delete')
        ) {
          sessionStorage.removeItem('orbit.test-fail-appointment-delete');
          throw new DOMException(
            'Synthetic deletion failure',
            'QuotaExceededError',
          );
        }
        return remove.call(this, key);
      };
    }, variant);
    const italian = variant.language === 'it';
    const add = italian ? 'Aggiungi appuntamento' : 'Add appointment';
    const title = 'Synthetic calendar deletion';
    await page.goto('/#/planner');
    await page.getByRole('button', { name: add, exact: true }).click();
    const editor = page.getByRole('dialog', { name: add, exact: true });
    await editor
      .getByLabel(italian ? 'Titolo' : 'Title', { exact: true })
      .fill(title);
    await editor
      .getByLabel(italian ? 'Ora di inizio' : 'Start time', { exact: true })
      .fill('09:00');
    await editor
      .getByLabel(italian ? 'Ora di fine' : 'End time', { exact: true })
      .fill('10:00');
    await editor.getByRole('button', { name: add, exact: true }).click();
    await expect(editor).not.toBeVisible();
    if (variant.width >= 1024)
      await page.locator('.canvas-event').filter({ hasText: title }).click();
    else
      await page
        .locator('.event-row')
        .getByRole('link', { name: title, exact: true })
        .click();
    const detail = page.getByRole('dialog', {
      name: italian ? 'Dettagli appuntamento' : 'Appointment details',
      exact: true,
    });
    const remove = detail.getByRole('button', {
      name: italian ? 'Elimina' : 'Delete',
      exact: true,
    });
    await expect(remove).toBeVisible();
    expect((await remove.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({
      path: testInfo.outputPath('appointment-detail-delete.png'),
    });
    const confirmation = page.getByRole('dialog', {
      name: italian ? 'Eliminare l’appuntamento?' : 'Delete appointment?',
      exact: true,
    });
    await remove.click();
    await expect(confirmation).toContainText(title);
    await confirmation
      .getByRole('button', {
        name: italian ? 'Annulla' : 'Cancel',
        exact: true,
      })
      .click();
    await expect(remove).toBeFocused();
    await remove.click();
    await page.keyboard.press('Escape');
    await expect(confirmation).not.toBeVisible();
    await expect(remove).toBeFocused();
    await remove.click();
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.evaluate(() =>
      sessionStorage.setItem('orbit.test-fail-appointment-delete', 'once'),
    );
    const confirm = confirmation.getByRole('button', {
      name: italian ? 'Elimina appuntamento' : 'Delete appointment',
      exact: true,
    });
    await confirm.click();
    await expect(confirmation.getByRole('alert')).toBeVisible();
    await expect(confirmation).toContainText(title);
    await expect(page).toHaveURL(/event=/);
    await confirm.click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page).not.toHaveURL(/event=/);
    await expect(page.locator('.event-row')).toHaveCount(0);
    await expect(page.locator('.canvas-event')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.event-row')).toHaveCount(0);
    await expect(page.locator('.canvas-event')).toHaveCount(0);
    expect(
      (await downloadBackup(page, italian ? 'Esporta backup' : 'Export backup'))
        .data.calendarEvents,
    ).toHaveLength(0);
  });
}
