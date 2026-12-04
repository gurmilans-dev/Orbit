import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// These API responses are simulated. A controlling service worker bypasses Playwright's routes.
// Real service-worker/offline behavior has its own backend-backed PWA suite.
test.use({ serviceWorkers: 'block' });

for (const language of ['en', 'it'] as const) {
  test(`account limit feedback preserves phone drafts and survives reload (${language})`, async ({
    page,
  }, info) => {
    const it = language === 'it';
    const account = {
      id: '88888888-8888-4888-8888-888888888888',
      email: 'synthetic-limits@example.test',
      verified: true,
    };
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(
      ({ account, language }) => {
        localStorage.setItem('orbit.active-account', JSON.stringify(account));
        localStorage.setItem('orbit.language', language);
      },
      { account, language },
    );
    await page.route('**/api/v1/auth/session', (route) =>
      route.fulfill({ json: { account, csrf: 'a'.repeat(64) } }),
    );
    await page.route('**/api/v1/sync/v2/bootstrap?*', (route) =>
      route.fulfill({
        json: { version: 2, accountId: account.id, cursor: '0', records: [] },
      }),
    );
    await page.route('**/api/v1/sync/v2/changes?*', (route) =>
      route.fulfill({
        json: {
          version: 2,
          accountId: account.id,
          cursor: '0',
          groups: [],
          hasMore: false,
        },
      }),
    );
    await page.route('**/api/v1/sync/v2/conflicts?*', (route) =>
      route.fulfill({ json: { conflicts: [] } }),
    );
    const operations: string[] = [];
    await page.route('**/api/v1/sync/v2/push', (route) => {
      operations.push(route.request().postData() ?? '');
      return route.fulfill({
        status: 413,
        json: { code: 'account_data_limit' },
      });
    });
    await page.goto('/#/today');
    const add = it ? 'Aggiungi attività' : 'Add task';
    await page
      .getByRole('main')
      .getByRole('button', { name: add, exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await dialog
      .getByLabel(it ? 'Titolo' : 'Title', { exact: true })
      .fill('Synthetic preserved limit task');
    await dialog.getByRole('button', { name: add, exact: true }).click();
    await expect(dialog).not.toBeVisible();
    const message = it ? 'Limite del server raggiunto' : 'Server limit reached';
    await expect(page.locator('footer')).toContainText(message);
    await expect(page.getByRole('main')).toContainText(
      'Synthetic preserved limit task',
    );
    await page.reload();
    await expect(page.locator('footer')).toContainText(message);
    await expect(page.getByRole('main')).toContainText(
      'Synthetic preserved limit task',
    );
    expect(operations.length).toBeGreaterThanOrEqual(2);
    expect(new Set(operations).size).toBe(1);
    await page.goto('/#/settings');
    const section = page.locator('.account-section');
    await expect(section).toContainText(
      it ? 'chiedi al gestore' : 'ask the server administrator',
    );
    await section.scrollIntoViewIfNeeded();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`account-limit-${language}.png`),
    });
  });
}
