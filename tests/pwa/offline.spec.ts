import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ request }) => {
  await request.post('/__test/build', { data: 'a' });
});
test('cold offline reopening precaches every destination, fonts, assets and icons without caching API responses', async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#/settings');
  await expect(
    page.getByText('App ready for offline reopening', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  const manifest = await page.evaluate(async () => {
    const url = document.querySelector<HTMLLinkElement>(
      'link[rel="manifest"]',
    )?.href;
    if (!url) throw new Error('Manifest missing');
    return (await (await fetch(url)).json()) as {
      icons: { src: string; sizes: string; purpose: string }[];
      display: string;
      start_url: string;
    };
  });
  expect(manifest.display).toBe('standalone');
  expect(manifest.start_url).toBe('./?launch=pwa');
  expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  await page.evaluate(async () => {
    await fetch('/api/v1/auth/session', { cache: 'no-store' });
  });
  const cached = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((r) => r.url),
        ),
      )
    ).flat(),
  );
  expect(cached.some((url) => new URL(url).pathname.endsWith('.woff2'))).toBe(
    true,
  );
  expect(cached.some((url) => url.includes('/api/'))).toBe(false);
  await page.goto('/#/today');
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Add task', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic offline favourite');
  await editor.getByRole('button', { name: 'Add task', exact: true }).click();
  await page
    .getByRole('button', {
      name: 'Add Synthetic offline favourite to favourites',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic offline favourite from favourites',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  // Close the only page, clear HTTP cache where supported implicitly through no-store serving,
  // then create a fresh page while the browser context is offline. Only the SW can serve it.
  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.setViewportSize({ width: 375, height: 812 });
  await offline.goto('/#/today');
  await expect(
    offline.getByRole('heading', { name: 'Tasks', exact: true }),
  ).toBeVisible();
  await offline
    .getByRole('combobox', { name: 'Task views' })
    .selectOption('favorites');
  await expect(
    offline.getByRole('button', {
      name: 'Remove Synthetic offline favourite from favourites',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await offline
    .getByRole('checkbox', {
      name: 'Complete Synthetic offline favourite',
      exact: true,
    })
    .click();
  await offline
    .getByRole('combobox', { name: 'Task views' })
    .selectOption('completed');
  await expect(
    offline.getByRole('checkbox', {
      name: 'Reopen Synthetic offline favourite',
      exact: true,
    }),
  ).toBeChecked();
  for (const [path, title] of [
    ['inbox', 'Inbox'],
    ['planner', 'Planner'],
    ['habits', 'Habits'],
    ['goals', 'Goals'],
    ['projects', 'Projects'],
    ['rewards', 'Rewards'],
    ['review', 'Review'],
    ['settings', 'Settings'],
  ]) {
    await offline.goto(`/#/${path}`);
    await expect(offline.locator('h1')).toContainText(title!);
  }
  await expect(
    offline.getByRole('button', { name: 'Export backup' }),
  ).toBeEnabled();
  const api = await offline.evaluate(async () => {
    try {
      await fetch('/api/v1/auth/session', { cache: 'no-store' });
      return 'unexpected';
    } catch {
      return 'offline';
    }
  });
  expect(api).toBe('offline');
  expect(errors).toEqual([]);
});
test('two app versions wait for every controlled window to close, preserving an active draft', async ({
  page,
  context,
  request,
}) => {
  await page.goto('/#/settings');
  await expect(
    page.getByText('App ready for offline reopening', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  const second = await context.newPage();
  await second.goto('/#/inbox');
  await expect(
    second.getByRole('textbox', { name: 'Capture a thought' }),
  ).toBeVisible();
  await second
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Unsent synthetic draft must survive update');
  await request.post('/__test/build', { data: 'b' });
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())?.update();
  });
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          (await navigator.serviceWorker.getRegistration())?.waiting?.state,
      ),
    )
    .toBe('installed');
  expect(
    await page.locator('meta[name="orbit-test-build"]').getAttribute('content'),
  ).toBe('a');
  await page.close();
  await expect(
    second.getByRole('textbox', { name: 'Capture a thought' }),
  ).toHaveValue('Unsent synthetic draft must survive update');
  expect(
    await second
      .locator('meta[name="orbit-test-build"]')
      .getAttribute('content'),
  ).toBe('a');
  await second.close();
  const reopened = await context.newPage();
  await reopened.goto('/#/settings');
  await expect
    .poll(async () =>
      reopened.locator('meta[name="orbit-test-build"]').getAttribute('content'),
    )
    .toBe('b');
  await expect(
    reopened.getByText('App ready for offline reopening', { exact: true }),
  ).toBeVisible();
});
test('installation help, Italian copy and narrow layout remain accessible in both themes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/#/settings');
  await page.getByText('iPhone / iPad', { exact: true }).click();
  await expect(page.getByText(/Open Orbit in Safari/)).toBeVisible();
  await page
    .locator('label')
    .filter({ has: page.locator('input[value="it"]') })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Account e sincronizzazione' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Orbit sul tuo telefono' }),
  ).toBeVisible();
  for (const theme of ['Chiaro', 'Scuro']) {
    await page.locator('label.theme-option').filter({ hasText: theme }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});
test('installation UI handles an available prompt, dismissal and installed state without reloading the workspace', async ({
  page,
}) => {
  await page.goto('/#/settings');
  await page.evaluate(() => {
    const event = Object.assign(
      new Event('beforeinstallprompt', { cancelable: true }),
      {
        prompt: async () => {},
        userChoice: Promise.resolve({ outcome: 'dismissed' }),
      },
    );
    window.dispatchEvent(event);
  });
  await page
    .getByRole('button', { name: 'Install Orbit', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Install Orbit', exact: true }),
  ).not.toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new Event('appinstalled'));
  });
  await expect(
    page.getByText('Installed on this device', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Settings');
});
