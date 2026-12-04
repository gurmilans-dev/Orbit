import { expect, type Page } from '@playwright/test';

/** Synthetic guest data only. Seed before opening the live search subscription. */
export async function seedSearchAppointments(page: Page, count: number) {
  await page.getByRole('button', { name: 'Search', exact: true }).waitFor();
  await page.evaluate(async (count) => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('orbit');
      open.onerror = () =>
        reject(open.error ?? new Error('Synthetic search seed open failed'));
      open.onsuccess = () => {
        const db = open.result;
        const transaction = db.transaction('calendarEvents', 'readwrite');
        const store = transaction.objectStore('calendarEvents');
        for (let index = 0; index < count; index++)
          store.add({
            id: crypto.randomUUID(),
            title: `Synthetic search sample ${index}`,
            location: 'Synthetic Mus\u00e9e',
            description: 'Riunione caffè with synthetic notes',
            startsAt: '2028-02-29T08:00:00.000Z',
            endsAt: '2028-02-29T09:00:00.000Z',
            timeZone: 'Europe/Rome',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          });
        transaction.oncomplete = () => {
          db.close();
          resolve();
        };
        transaction.onerror = () => {
          db.close();
          reject(
            transaction.error ??
              new Error('Synthetic search seed transaction failed'),
          );
        };
      };
    });
  }, count);
}
export async function openAppointmentSearch(page: Page, query: string) {
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page
    .getByRole('searchbox', { name: 'Search appointments', exact: true })
    .fill(query);
  await expect(
    page.locator('.appointment-search .event-row').first(),
  ).toBeVisible();
}
