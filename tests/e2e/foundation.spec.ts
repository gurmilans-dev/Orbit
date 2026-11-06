import type { Page } from '@playwright/test';
import { expect, expectDialogFocus, test } from './fixtures';
import AxeBuilder from '@axe-core/playwright';
import { addTodayTask } from './task-helpers';

async function navigate(page: Page, name: string) {
  const previousUrl = page.url();
  const opener = page.getByRole('button', { name: 'Open navigation' });
  if (await opener.isVisible()) await opener.click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name, exact: true })
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Navigation' }),
  ).not.toBeVisible();
  const heading = page.getByRole('heading', {
    level: 1,
    name: name === 'Today' ? 'Tasks' : name,
    exact: true,
  });
  await expect(heading).toBeVisible();
  if (page.url() !== previousUrl) await expect(heading).toBeFocused();
}

async function checkLayout(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test('navigation, static deep links, history and the keyboard skip link', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Tasks' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible();
  await navigate(page, 'Habits');
  await expect(
    page.getByRole('button', { name: 'Create habit', exact: true }),
  ).toBeEnabled();
  await navigate(page, 'Planner');
  await expect(
    page.getByRole('button', { name: 'Add appointment', exact: true }),
  ).toBeEnabled();
  for (const title of ['Rewards', 'Review']) {
    await navigate(page, title);
    await expect(
      page.getByRole('heading', { level: 1, name: title, exact: true }),
    ).toBeFocused();
    await expect(
      page
        .getByRole('navigation')
        .getByRole('link', { name: title, exact: true }),
    ).toHaveAttribute('aria-current', 'page');
  }
  await page.reload();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Review' }),
  ).toBeVisible();
  await navigate(page, 'Today');
  await page.goBack();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Review' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/#\/review$/);
});

test('appearance follows the device and explicit choices survive refresh', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/settings');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const appearance = page.getByRole('region', { name: 'Appearance' });
  await appearance.getByText('Dark', { exact: true }).click();
  await expect(appearance.getByRole('status')).toHaveText(
    'Appearance saved on this device.',
  );
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(appearance.getByRole('radio', { name: /^Dark/ })).toBeChecked();
  await appearance.getByRole('radio', { name: /^Dark/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(
    appearance.getByRole('radio', { name: /^System/ }),
  ).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('Italian can be chosen in Settings, applies at once and survives refresh', async ({
  page,
}) => {
  await page.goto('/#/settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const language = page.getByRole('region', { name: 'Language' });
  await expect(language.getByRole('radio', { name: /^System/ })).toBeChecked();
  // The region is renamed once Italian applies, so locate the unique radio by page.
  const italian = page.getByRole('radio', { name: /^Italiano/ });
  await language.getByRole('radio', { name: /^English/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(italian).toBeChecked();
  // The page updates in place: focus stays on the choice, nothing remounts.
  await expect(italian).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Impostazioni' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Lingua' }).getByRole('status'),
  ).toHaveText('Lingua salvata su questo dispositivo.');
  await expect(page).toHaveTitle('Impostazioni · Orbit');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await page
    .getByRole('navigation', { name: 'Principale' })
    .getByRole('link', { name: 'Oggi', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Attività' }),
  ).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Attività' })).toBeVisible();
  await expect(page.getByLabel('Pianifica per', { exact: true })).toHaveValue(
    /^\d{4}-\d{2}-\d{2}$/,
  );
  await page.getByRole('button', { name: 'Aggiungi attività' }).click();
  const dialog = page.getByRole('dialog', { name: 'Aggiungi attività' });
  await dialog.getByLabel('Titolo').fill('Attività sintetica');
  await dialog.getByRole('button', { name: 'Aggiungi attività' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Attività aggiunta.' }),
  ).toBeVisible();
  await expect(
    page.getByText('Attività sintetica', { exact: true }),
  ).toBeVisible();
  await checkLayout(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await expect(
    page.getByRole('navigation', { name: 'Accesso rapido' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apri menu' })).toBeVisible();
  await checkLayout(page);

  await page.goto('/#/settings');
  await page
    .getByRole('region', { name: 'Lingua' })
    .getByText('English', { exact: true })
    .click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Settings' }),
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('mobile drawer supports keyboard dismissal and restores focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Open navigation' });
  await expect(
    page.getByRole('banner').getByRole('button', { name: 'Open navigation' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Quick access' })
      .getByRole('button', { name: 'Open navigation' }),
  ).toHaveCount(0);
  await open.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await checkLayout(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(open).toBeFocused();
  await navigate(page, 'Settings');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Settings' }),
  ).toBeFocused();
  const quickAccess = page.getByRole('navigation', { name: 'Quick access' });
  await quickAccess.getByRole('link', { name: 'Today', exact: true }).click();
  await quickAccess
    .getByRole('link', { name: 'Settings', exact: true })
    .click();
  await expect(
    quickAccess.getByRole('link', { name: 'Settings', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('heading', { name: 'Settings', exact: true }),
  ).toBeFocused();
});

test('IndexedDB initializes and retains a synthetic record across refresh', async ({
  page,
}) => {
  await page.goto('/#/settings');
  await expect(page.getByText('Available', { exact: true })).toBeVisible();
  const fixture = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Synthetic persistence fixture',
    status: 'open',
    priority: 'none',
    scheduledDate: '2026-03-29',
    createdAt: '2026-10-19T10:00:00.000Z',
    updatedAt: '2026-10-19T10:00:00.000Z',
  };
  await page.evaluate(async (record) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('orbit');
      request.onerror = () =>
        reject(request.error ?? new Error('Could not open test storage'));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction('tasks', 'readwrite');
        transaction.objectStore('tasks').add(record);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => {
          database.close();
          reject(transaction.error ?? new Error('Test transaction failed'));
        };
      };
    });
  }, fixture);
  await page.reload();
  await expect(page.getByText('Available', { exact: true })).toBeVisible();
  const persisted = await page.evaluate(
    async (id) =>
      new Promise<unknown>((resolve, reject) => {
        const request = indexedDB.open('orbit');
        request.onerror = () =>
          reject(request.error ?? new Error('Could not open test storage'));
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('tasks', 'readonly');
          const read: IDBRequest<unknown> = transaction
            .objectStore('tasks')
            .get(id);
          read.onsuccess = () => resolve(read.result);
          read.onerror = () =>
            reject(read.error ?? new Error('Could not read test record'));
          transaction.oncomplete = () => database.close();
        };
      }),
    fixture.id,
  );
  expect(persisted).toEqual(fixture);
});

test('storage denial shows recovery feedback without attempting deletion', async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('orbit.test-storage-deletes', '0');
    Object.defineProperty(indexedDB, 'open', {
      value: () => {
        throw new DOMException('Synthetic denied access', 'SecurityError');
      },
    });
    Object.defineProperty(indexedDB, 'deleteDatabase', {
      value: () => {
        sessionStorage.setItem('orbit.test-storage-deletes', '1');
        throw new Error('Unexpected database deletion');
      },
    });
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText(
    'Local data is unavailable',
  );
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toContainText(
    'has not cleared or replaced your data',
  );
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem('orbit.test-storage-deletes'),
    ),
  ).toBe('0');
  await expect(page.locator('.task-row')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Add task', exact: true }),
  ).not.toBeVisible();
});

test('theme saving failure is visible while the appearance still changes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Synthetic denied access', 'SecurityError');
    };
  });
  await page.goto('/#/settings');
  await page.getByText('Dark', { exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('alert')).toContainText(
    'Your browser prevented saving the preference',
  );
});

test('Today advances at device-local midnight without a reload', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-03-28T22:59:58.000Z') });
  await page.clock.pauseAt(new Date('2026-03-28T22:59:59.000Z'));
  await page.goto('/');
  await expect(page.getByLabel('Plan for', { exact: true })).toHaveValue(
    '2026-03-28',
  );
  await page.clock.fastForward(1200);
  await expect(page.getByLabel('Plan for', { exact: true })).toHaveValue(
    '2026-03-29',
  );
});

test('narrow screens support enlarged text and landscape navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await checkLayout(page);
  await navigate(page, 'Settings');
  await checkLayout(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '';
  });
  await page.setViewportSize({ width: 667, height: 375 });
  await navigate(page, 'Review');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Review' }),
  ).toBeFocused();
  await checkLayout(page);
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`responsive themes and accessibility at ${width}px`, async ({
    page,
  }, testInfo) => {
    // Each case audits many screens/dialogs in both themes; allow the full workload in every engine.
    test.setTimeout(240_000);
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/today');
    await addTodayTask(page, 'Synthetic daily priority', {
      dueDate: '2026-10-18',
      priority: 'high',
    });
    await page
      .getByRole('button', {
        name: 'Add Synthetic daily priority to favourites',
        exact: true,
      })
      .click();
    await addTodayTask(page, 'Synthetic overdue activity', {
      scheduledDate: '2026-10-18',
    });
    await addTodayTask(
      page,
      'Synthetic activity with a longer title that wraps on narrow screens',
    );
    await navigate(page, 'Inbox');
    await page
      .getByRole('textbox', { name: 'Capture a thought' })
      .fill(
        'Synthetic capture with enough context to inspect the Inbox layout.',
      );
    await page
      .getByRole('button', { name: 'Add to Inbox', exact: true })
      .click();
    await expect(page.locator('.inbox-item')).toHaveCount(1);
    for (const theme of ['Light', 'Dark']) {
      await navigate(page, 'Settings');
      await page.getByText(theme, { exact: true }).click();
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        theme.toLowerCase(),
      );
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`settings-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await navigate(page, 'Today');
      await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible();
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`today-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await page
        .getByLabel('Actions for Synthetic daily priority', { exact: true })
        .click();
      await page.getByRole('button', { name: 'Edit', exact: true }).click();
      const editor = page.getByRole('dialog', { name: 'Edit task' });
      await expectDialogFocus(
        editor,
        editor.getByRole('textbox', { name: 'Title' }),
      );
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`editor-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await editor.getByLabel('Title', { exact: true }).fill('   ');
      await editor.getByRole('button', { name: 'Save changes' }).click();
      await expect(editor.getByRole('alert')).toHaveText('Enter a title');
      await checkLayout(page);
      await editor
        .getByLabel('Title', { exact: true })
        .fill('Synthetic daily priority');
      await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
      await page
        .getByLabel('Actions for Synthetic daily priority', { exact: true })
        .click();
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      const deletion = page.getByRole('dialog', { name: 'Delete task?' });
      await checkLayout(page);
      await deletion.getByRole('button', { name: 'Cancel' }).click();
      await navigate(page, 'Inbox');
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`inbox-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await page
        .getByRole('button', { name: 'Convert to task', exact: true })
        .click();
      await checkLayout(page);
      await page
        .getByRole('dialog', { name: 'Convert to task' })
        .getByRole('button', { name: 'Cancel', exact: true })
        .click();
      await navigate(page, 'Settings');
      const backup = {
        app: 'orbit',
        formatVersion: 1,
        schemaVersion: 2,
        exportedAt: '2026-10-19T10:00:00.000Z',
        data: {
          goals: [],
          projects: [],
          tasks: [],
          inboxItems: [],
          dailyPlans: [],
        },
      };
      await page
        .getByLabel('Restore from a backup', { exact: true })
        .setInputFiles({
          name: 'synthetic-empty-backup.json',
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify(backup)),
        });
      const restore = page.getByRole('dialog', { name: 'Replace local data?' });
      await expect(
        restore.getByRole('heading', { name: 'Replace local data?' }),
      ).toBeInViewport({ ratio: 1 });
      await expectDialogFocus(
        restore,
        restore.getByRole('button', { name: 'Cancel', exact: true }),
      );
      await expect(
        restore.getByRole('button', { name: 'Cancel', exact: true }),
      ).toBeInViewport({ ratio: 1 });
      await expect(
        restore.getByRole('button', {
          name: 'Replace local data',
          exact: true,
        }),
      ).toBeInViewport({ ratio: 1 });
      const details = restore.getByRole('region', {
        name: 'Confirmation details',
        exact: true,
      });
      expect(await details.evaluate((element) => element.scrollTop)).toBe(0);
      await expect(details.locator('.dialog-description')).toBeInViewport({
        ratio: 1,
      });
      await checkLayout(page);
      await page.screenshot({
        path: testInfo.outputPath(`restore-${theme.toLowerCase()}.png`),
        fullPage: true,
      });
      await restore.getByRole('button', { name: 'Cancel' }).click();
    }
  });
}
