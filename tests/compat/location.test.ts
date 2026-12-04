import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import {
  chromium,
  expect,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { fixture, user } from '../../server/tests/helpers';

// Static assets come from two independently built distributions. All API traffic
// reaches the same real Fastify server, isolated MySQL database and test mailbox.
void test(
  'a released client edits an event with a hidden location, then upgrades with pending edits',
  { timeout: 150_000 },
  async () => {
    const prior = process.env.ORBIT_LEGACY_DIST;
    assert.ok(prior, 'Set ORBIT_LEGACY_DIST to the built c40d374 distribution');
    const current = resolve('dist');
    assert.notEqual(
      await readFile(resolve(prior, 'index.html'), 'utf8'),
      await readFile(resolve(current, 'index.html'), 'utf8'),
    );
    const origin = 'http://127.0.0.1:5187';
    const f = await fixture(origin);
    const browser = await chromium.launch();
    try {
      await f.app.listen({ host: '127.0.0.1', port: 5187 });
      const { email } = await user(f.app, true, origin);
      const device = async (directory: () => string) => {
        const context = await browser.newContext({
          baseURL: origin,
          locale: 'en-GB',
          serviceWorkers: 'block',
        });
        await context.route(origin + '/**', async (route) => {
          const path = new URL(route.request().url()).pathname;
          if (path.startsWith('/api/')) return route.continue();
          const root = resolve(directory());
          const file = resolve(
            root,
            '.' + (path === '/' ? '/index.html' : path),
          );
          assert.ok(file.startsWith(root + sep));
          await route.fulfill({ path: file });
        });
        const page = await context.newPage();
        await page.goto('/#/settings');
        await page
          .getByRole('button', { name: 'Sign in', exact: true })
          .click();
        const login = page.getByRole('dialog', { name: 'Sign in' });
        await login.getByLabel('Email address').fill(email);
        await login
          .getByLabel('Password', { exact: true })
          .fill('Synthetic orbit passphrase!');
        await login
          .getByRole('button', { name: 'Sign in', exact: true })
          .click();
        await expect(page.locator('.account-identity')).toContainText('Synced');
        return { page, context };
      };
      const sync = async (page: Page) => {
        await page.goto('/#/settings');
        await page
          .getByRole('button', { name: 'Sync now', exact: true })
          .click();
        await expect(page.locator('.account-identity')).toContainText('Synced');
      };
      const detail = async (page: Page, title: string) => {
        await page.goto('/#/planner');
        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await page.getByRole('searchbox').fill(title);
        await page
          .locator('.appointment-search')
          .getByRole('link', { name: title, exact: true })
          .click();
        return page.getByRole('dialog', { name: 'Appointment details' });
      };
      const title = 'Synthetic hybrid appointment';
      const place = 'Synthetic Hall 37';
      const modern = await device(() => current);
      const page = modern.page;
      await page.goto('/#/planner');
      await page
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      const editor = page.getByRole('dialog');
      await editor.getByLabel('Title', { exact: true }).fill(title);
      await editor.getByLabel('Location or address').fill(place);
      await editor
        .getByRole('button', { name: 'Add appointment', exact: true })
        .click();
      await expect(editor).not.toBeVisible();
      await sync(page);
      let oldAssets = prior;
      const legacy = await device(() => oldAssets);
      const rename = async (
        oldTitle: string,
        next: string,
        offline?: BrowserContext,
      ) => {
        const viewer = await detail(legacy.page, oldTitle);
        await expect(viewer).not.toContainText(place);
        await viewer
          .getByRole('button', { name: 'Edit appointment', exact: true })
          .click();
        const fields = legacy.page.getByRole('dialog', {
          name: 'Edit appointment',
        });
        await expect(fields.getByLabel('Location or address')).toHaveCount(0);
        if (offline) await offline.setOffline(true);
        await fields.getByLabel('Title', { exact: true }).fill(next);
        await fields.getByRole('button', { name: 'Save changes' }).click();
        await expect(viewer).toContainText(next);
        await viewer
          .getByRole('button', { name: 'Close', exact: true })
          .click();
      };
      await rename(title, 'Synthetic legacy edit');
      await sync(legacy.page);
      await sync(page);
      const updated = await detail(page, 'Synthetic legacy edit');
      await expect(updated).toContainText(place);
      await rename(
        'Synthetic legacy edit',
        'Synthetic pending edit',
        legacy.context,
      );
      oldAssets = current;
      await legacy.page.close();
      await legacy.context.setOffline(false);
      const upgraded = await legacy.context.newPage();
      await upgraded.goto('/#/settings');
      await sync(upgraded);
      const restored = await detail(upgraded, 'Synthetic pending edit');
      await expect(restored).toContainText(place);
      await sync(page);
      await expect(await detail(page, 'Synthetic pending edit')).toContainText(
        place,
      );
      oldAssets = prior;
      await upgraded.reload();
      await expect(
        upgraded.getByText(/opened by a newer version of Orbit/),
      ).toBeVisible();
      oldAssets = current;
      await upgraded.goto('/#/settings');
      await upgraded.reload();
      await sync(upgraded);
      await expect(
        await detail(upgraded, 'Synthetic pending edit'),
      ).toContainText(place);
    } finally {
      await browser.close();
      await f.close();
    }
  },
);
