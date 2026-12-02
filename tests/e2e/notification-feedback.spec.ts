import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// These device/API responses are simulated. A controlling real worker bypasses
// Playwright routes; production worker behavior belongs to tests/pwa.
test.use({ serviceWorkers: 'block' });

for (const language of ['en', 'it'] as const) {
  test(`push recovery distinguishes server credentials and expired device registration (${language})`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const account = {
      id: '88888888-8888-4888-8888-888888888888',
      email: 'synthetic-push@example.test',
      verified: true,
    };
    const releaseBinding = 'orbit:test-release-notification-binding';
    await page.addInitScript(
      ({ language, account, releaseBinding }) => {
        localStorage.setItem('orbit.language', language);
        localStorage.setItem('orbit.theme', 'dark');
        localStorage.setItem('orbit.active-account', JSON.stringify(account));
        // Hold initialization while the cached account and server config become available.
        void navigator.locks.request(
          'orbit-account-change',
          () =>
            new Promise<void>((resolve) => {
              window.addEventListener(releaseBinding, () => resolve(), {
                once: true,
              });
            }),
        );
        // Permission, subscription and delivery are simulated; no external push is sent.
        const subscription = {
          toJSON: () => ({
            endpoint: 'https://push.example.test/synthetic',
            keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
          }),
          unsubscribe: () => Promise.resolve(true),
        };
        Object.defineProperty(window, 'PushManager', {
          configurable: true,
          value: class {},
        });
        Object.defineProperty(window, 'Notification', {
          configurable: true,
          value: {
            permission: 'granted',
            requestPermission: () => Promise.resolve('granted'),
          },
        });
        Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
          configurable: true,
          value: () =>
            Promise.resolve({
              active: {},
              pushManager: {
                getSubscription: () => Promise.resolve(subscription),
                subscribe: () => Promise.resolve(subscription),
              },
            }),
        });
      },
      { language, account, releaseBinding },
    );
    await page.route('**/api/v1/**', (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/session'))
        return route.fulfill({ json: { account, csrf: 'b'.repeat(64) } });
      if (path.endsWith('/notifications/config'))
        return route.fulfill({
          json: { enabled: true, publicKey: 'B'.repeat(87) },
        });
      if (path.includes('/sync/'))
        return route.fulfill({
          status: 401,
          json: { code: 'sign_in_required' },
        });
      return route.fulfill({ json: { ok: true } });
    });
    let outcome = 'push_auth_failed';
    let subscribed = 0;
    await page.route('**/api/v1/notifications/subscribe', (route) => {
      subscribed++;
      return route.fulfill({ json: { ok: true } });
    });
    let release!: () => void;
    const waiting = new Promise<void>((resolve) => {
      release = resolve;
    });
    let first = true;
    await page.route('**/api/v1/notifications/test', async (route) => {
      if (first) {
        first = false;
        await waiting;
      }
      await route.fulfill(
        outcome
          ? { status: 502, json: { code: outcome } }
          : { json: { ok: true } },
      );
    });
    const configLoaded = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/v1/notifications/config' &&
        response.ok(),
    );
    await page.goto('/#/settings');
    const controls = page.getByRole('region', {
      name:
        language === 'it'
          ? 'Notifiche degli appuntamenti'
          : 'Appointment notifications',
      exact: true,
    });
    const enable =
      language === 'it'
        ? 'Attiva su questo dispositivo'
        : 'Enable on this device';
    const send =
      language === 'it' ? 'Invia notifica di prova' : 'Send test notification';
    const enableButton = controls.getByRole('button', {
      name: enable,
      exact: true,
    });
    await configLoaded;
    await expect(controls.getByRole('status')).toHaveText(
      language === 'it'
        ? 'Preparazione delle notifiche su questo dispositivo…'
        : 'Preparing notifications on this device…',
    );
    await expect(enableButton).toBeDisabled();
    await page.evaluate((event) => {
      window.dispatchEvent(new Event(event));
    }, releaseBinding);
    await enableButton.click();
    await expect(controls.getByRole('button', { name: send })).toBeEnabled();
    const previous = subscribed;
    await controls.getByRole('button', { name: send }).click();
    await expect(
      controls.getByRole('button', {
        name:
          language === 'it'
            ? 'Invio notifica di prova…'
            : 'Sending test notification…',
      }),
    ).toBeDisabled();
    await expect.poll(() => subscribed).toBeGreaterThan(previous);
    release();
    await expect(controls.getByRole('alert')).toContainText('401/403');
    await expect(controls.getByRole('alert')).toContainText('VAPID');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: info.outputPath('push-provider-error-phone.png'),
    });
    outcome = 'push_subscription_expired';
    await controls.getByRole('button', { name: send }).click();
    await expect(controls.getByRole('alert')).toContainText(
      language === 'it' ? 'riattivale' : 'enable them again',
    );
    await expect(controls.getByRole('alert')).not.toContainText('401/403');
    await controls
      .getByRole('button', {
        name:
          language === 'it'
            ? 'Disattiva su questo dispositivo'
            : 'Disable on this device',
        exact: true,
      })
      .click();
    await enableButton.click();
    outcome = '';
    await controls.getByRole('button', { name: send }).click();
    await expect(controls.locator('.form-feedback')).toContainText(
      language === 'it' ? 'ha accettato la prova' : 'accepted the test',
    );
    await expect(controls.getByRole('alert')).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
