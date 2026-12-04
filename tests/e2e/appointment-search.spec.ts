import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { createEventThroughUI } from './event-helpers';
import {
  seedSearchAppointments,
  openAppointmentSearch,
} from './appointment-search-helpers';

for (const variant of [
  { width: 375, italian: true, theme: 'dark' },
  { width: 1440, italian: false, theme: 'light' },
]) {
  test(`search preserves actions and calendar context at ${variant.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: variant.width, height: 900 });
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    await page.addInitScript(({ italian, theme }) => {
      localStorage.setItem('orbit.language', italian ? 'it' : 'en');
      localStorage.setItem('orbit.theme', theme);
    }, variant);
    const it = variant.italian;
    if (it) {
      await page.goto('/#/settings');
      await page
        .getByRole('combobox', {
          name: 'Mappe su questo dispositivo',
          exact: true,
        })
        .selectOption('apple');
      await page.reload();
      await expect(
        page.getByRole('combobox', {
          name: 'Mappe su questo dispositivo',
          exact: true,
        }),
      ).toHaveValue('apple');
    }
    await page.goto('/#/planner');
    const add = it ? 'Aggiungi appuntamento' : 'Add appointment';
    await page
      .getByRole('button', { name: it ? 'Mese' : 'Month', exact: true })
      .click();
    await page.getByRole('button', { name: add, exact: true }).click();
    const editor = page.getByRole('dialog', { name: add, exact: true });
    const title = 'Synthetic Caffè appointment';
    await editor
      .getByLabel(it ? 'Titolo' : 'Title', { exact: true })
      .fill(title);
    await editor
      .getByLabel(it ? 'Data di inizio' : 'Start date', { exact: true })
      .fill('2028-02-29');
    await editor
      .getByLabel(it ? 'Ora di inizio' : 'Start time', { exact: true })
      .fill('09:00');
    await editor
      .getByLabel(it ? 'Ora di fine' : 'End time', { exact: true })
      .fill('10:00');
    const addressField = it ? 'Luogo o indirizzo' : 'Location or address';
    const place = 'Synthetic hall & gate #3';
    await editor.getByLabel(addressField).fill(place);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text: string) => {
            sessionStorage.setItem('test-copied-address', text);
            return Promise.resolve();
          },
        },
      });
      window.open = (url, target, features) => {
        sessionStorage.setItem(
          'test-directions',
          JSON.stringify([String(url), target, features]),
        );
        return null;
      };
    });
    await editor.getByRole('button', { name: add, exact: true }).click();
    await expect(editor).not.toBeVisible();
    await page
      .getByRole('button', { name: it ? 'Cerca' : 'Search', exact: true })
      .click();
    const input = page.getByRole('searchbox', {
      name: it ? 'Cerca appuntamenti' : 'Search appointments',
    });
    await expect(
      it ? page.locator('#appointment-search-heading') : input,
    ).toBeFocused();
    await input.fill('caffe');
    const row = page.locator('.appointment-search .event-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('2028');
    await page.screenshot({
      path: testInfo.outputPath('appointment-search.png'),
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await row.getByRole('link', { name: title, exact: true }).click();
    const detail = page.getByRole('dialog', {
      name: it ? 'Dettagli appuntamento' : 'Appointment details',
      exact: true,
    });
    await expect(detail).toContainText(place);
    await detail
      .getByRole('button', { name: it ? 'Copia indirizzo' : 'Copy address' })
      .click();
    await expect(detail.getByRole('status')).toContainText(
      it ? 'Indirizzo copiato.' : 'Address copied.',
    );
    expect(
      await page.evaluate(() => sessionStorage.getItem('test-copied-address')),
    ).toBe(place);
    expect(
      await page.evaluate(() => sessionStorage.getItem('test-directions')),
    ).toBeNull();
    await detail
      .getByRole('button', { name: it ? 'Indicazioni' : 'Directions' })
      .click();
    const url = new URL(
      it
        ? 'https://maps.apple.com/directions'
        : 'https://www.google.com/maps/dir/?api=1',
    );
    url.searchParams.set('destination', place);
    expect(
      await page.evaluate(() => sessionStorage.getItem('test-directions')),
    ).toBe(JSON.stringify([url.href, '_blank', 'noopener,noreferrer']));
    await detail
      .getByRole('button', { name: it ? 'Chiudi' : 'Close', exact: true })
      .click();
    await expect(input).toHaveValue('caffe');
    await row.locator('.row-actions summary').click();
    await row
      .getByRole('button', { name: it ? 'Modifica' : 'Edit', exact: true })
      .click();
    const edit = page.getByRole('dialog', {
      name: it ? 'Modifica appuntamento' : 'Edit appointment',
      exact: true,
    });
    await edit.getByLabel(addressField).fill('');
    await edit
      .getByLabel(it ? 'Titolo' : 'Title', { exact: true })
      .fill('Synthetic renamed appointment');
    await edit
      .getByRole('button', {
        name: it ? 'Salva modifiche' : 'Save changes',
        exact: true,
      })
      .click();
    await expect(edit).not.toBeVisible();
    await expect(row).toHaveCount(0);
    await input.fill('renamed');
    await expect(row).toHaveCount(1);
    await page
      .getByRole('button', {
        name: it ? 'Torna all’agenda' : 'Back to planner',
        exact: true,
      })
      .click();
    await expect(
      page.locator('.month-day[aria-pressed="true"]'),
    ).toHaveAttribute('data-date', '2026-10-19');
    await expect(
      page.getByRole('button', { name: it ? 'Cerca' : 'Search', exact: true }),
    ).toBeFocused();
    await page
      .getByRole('button', { name: it ? 'Cerca' : 'Search', exact: true })
      .click();
    await input.fill('renamed');
    await row
      .getByRole('button', {
        name: it ? 'Mostra nell’agenda' : 'Show in planner',
        exact: true,
      })
      .click();
    await expect(
      page.locator('.month-day[aria-pressed="true"]'),
    ).toHaveAttribute('data-date', '2028-02-29');
    await page
      .getByRole('button', { name: it ? 'Cerca' : 'Search', exact: true })
      .click();
    await input.fill('renamed');
    await row.locator('.appointment-title').click();
    await expect(
      detail.getByRole('button', { name: it ? 'Indicazioni' : 'Directions' }),
    ).toHaveCount(0);
    await detail
      .getByRole('button', { name: it ? 'Elimina' : 'Delete', exact: true })
      .click();
    const confirmation = page.getByRole('dialog', {
      name: it ? 'Eliminare l’appuntamento?' : 'Delete appointment?',
      exact: true,
    });
    await confirmation
      .getByRole('button', {
        name: it ? 'Elimina appuntamento' : 'Delete appointment',
        exact: true,
      })
      .click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(row).toHaveCount(0);
    await expect(input).toHaveValue('renamed');
    await page.reload();
    await expect(page.locator('.appointment-search')).toHaveCount(0);
  });
}

// Creating the synthetic archive is setup. Keep its disk I/O outside the
// time budget for searching, retrying reads, pagination and accessibility.
const archiveTest = test.extend<{ archive: Page }>({
  archive: [
    async ({ page }, use) => {
      await page.setViewportSize({ width: 320, height: 900 });
      await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
      await page.goto('/#/planner');
      await seedSearchAppointments(page, 5000);
      await use(page);
    },
    { timeout: 120_000 },
  ],
});
archiveTest(
  '5000 searchable appointments render progressively, recover from a read failure and reflow at 320px',
  async ({ archive: page }) => {
    archiveTest.setTimeout(90_000);
    await page.evaluate(() => {
      // eslint-disable-next-line @typescript-eslint/unbound-method
      const getAll = IDBObjectStore.prototype.getAll;
      IDBObjectStore.prototype.getAll = function (
        this: IDBObjectStore,
        ...args: Parameters<typeof getAll>
      ) {
        if (
          this.name === 'calendarEvents' &&
          sessionStorage.getItem('orbit.test-search-read')
        ) {
          sessionStorage.removeItem('orbit.test-search-read');
          throw new DOMException('Synthetic read failure', 'UnknownError');
        }
        return getAll.apply(this, args);
      };
      sessionStorage.setItem('orbit.test-search-read', 'once');
    });
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByRole('searchbox').fill('caffe');
    await expect(page.getByRole('alert')).toContainText('could not be loaded');
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(
      page.getByText('5000 matching appointments', { exact: true }),
    ).toBeVisible();
    const rows = page.locator('.appointment-search .event-row');
    await expect(rows).toHaveCount(50);
    await page.getByRole('button', { name: 'Show more', exact: true }).click();
    await expect(rows).toHaveCount(100);
    await page.getByRole('button', { name: 'Past', exact: true }).click();
    await expect(rows).toHaveCount(0);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(rows).toHaveCount(50);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    // Keep large-data/paging/reflow coverage above; audit a focused result at enlarged
    // text so WebKit's repeated contrast scan does not dominate the data stress test.
    await page.getByRole('searchbox').fill('musee sample 4999');
    await expect(rows).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  },
);

test('another tab updates search results without losing an appointment editor draft', async ({
  page,
  context,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/planner');
  await createEventThroughUI(
    page,
    'Synthetic shared search record',
    '2028-02-29',
  );
  await openAppointmentSearch(page, 'shared search');
  const other = await context.newPage();
  await other.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await other.goto('/#/planner');
  await openAppointmentSearch(other, 'shared search');
  const row = page.locator('.appointment-search .event-row');
  await row.locator('summary').click();
  await row.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit appointment' });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic local draft');
  const otherRow = other.locator('.appointment-search .event-row');
  await otherRow.locator('summary').click();
  await otherRow.getByRole('button', { name: 'Edit', exact: true }).click();
  const otherEditor = other.getByRole('dialog', { name: 'Edit appointment' });
  await otherEditor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic remote rename');
  await otherEditor.getByRole('button', { name: 'Save changes' }).click();
  await expect(otherEditor).not.toBeVisible();
  await page.bringToFront();
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic local draft',
  );
  await expect(row).toHaveCount(0);
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  await expect(page.getByRole('searchbox')).toHaveValue('shared search');
  await other.close();
});
