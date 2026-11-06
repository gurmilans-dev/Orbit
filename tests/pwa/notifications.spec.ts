import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { emailToken } from '../../server/tests/helpers';
import type { PushPayload } from '../../shared/notifications';

test('custom production worker deduplicates simulated pushes and blocks notification clicks immediately after offline logout', async ({
  page,
  context,
  request,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Playwright worker evaluation and notification permission are exercised in Chromium; portable logic also has unit tests.',
  );
  await request.post('/__test/build', { data: 'a' });
  await context.setExtraHTTPHeaders({ 'x-orbit-test-device': '230' });
  await context.grantPermissions(['notifications'], {
    origin: 'http://127.0.0.1:4179',
  });
  await page.addInitScript(() => {
    const subscription = {
      toJSON: () => ({
        endpoint: 'https://push.example.test/synthetic',
        keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
      }),
      unsubscribe: () => Promise.resolve(true),
    };
    // Only the subscription transport is simulated; the production SW and IDB are real.
    PushManager.prototype.getSubscription = () =>
      Promise.resolve(subscription as unknown as PushSubscription);
    PushManager.prototype.subscribe = () =>
      Promise.resolve(subscription as unknown as PushSubscription);
    // Headless Windows reports Notification.permission=denied even when the
    // automation permission query is granted. Consent/display are simulated,
    // not evidence of physical OS delivery.
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
    Object.defineProperty(window, '__permissionRequests', {
      value: 0,
      writable: true,
    });
    Notification.requestPermission = () => {
      Reflect.set(
        window,
        '__permissionRequests',
        Number(Reflect.get(window, '__permissionRequests')) + 1,
      );
      return Promise.resolve('granted');
    };
  });
  await page.goto('/#/settings');
  await expect(
    page.getByText('App ready for offline reopening', { exact: true }),
  ).toBeVisible();
  const email = `orbit-push-${randomUUID()}@example.test`;
  const password = 'Synthetic orbit passphrase!';
  await page.evaluate(
    async ({ email, password }) => {
      const response = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) throw new Error('Synthetic registration failed');
    },
    { email, password },
  );
  const token = await emailToken(email, 'verify');
  await page.evaluate(async (token) => {
    const response = await fetch('/api/v1/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (!response.ok) throw new Error('Synthetic verification failed');
  }, token);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const login = page.getByRole('dialog', { name: 'Sign in', exact: true });
  await login.getByLabel('Email address').fill(email);
  await login.getByLabel('Password', { exact: true }).fill(password);
  await login.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(login).not.toBeVisible();
  const controls = page.getByRole('region', {
    name: 'Appointment notifications',
    exact: true,
  });
  expect(
    await page.evaluate(
      () => Reflect.get(window, '__permissionRequests') as number,
    ),
  ).toBe(0);
  await controls
    .getByRole('button', { name: 'Enable on this device', exact: true })
    .click();
  await expect(controls).toContainText('Push notifications are enabled');
  expect(
    await page.evaluate(
      () => Reflect.get(window, '__permissionRequests') as number,
    ),
  ).toBe(1);
  await page.route('**/api/v1/notifications/test', (route) =>
    route.fulfill({ status: 502, json: { code: 'push_auth_failed' } }),
  );
  await controls
    .getByRole('button', { name: 'Send test notification', exact: true })
    .click();
  await expect(controls.getByRole('alert')).toContainText('401/403');
  await page.unroute('**/api/v1/notifications/test');
  await controls
    .getByRole('button', { name: 'Send test notification', exact: true })
    .click();
  await expect(controls).toContainText('The push service accepted the test');
  const device = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('orbit-device-notifications');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error ?? new Error('IndexedDB read failed'));
    });
    return new Promise<{ accountId: string; installationId: string }>(
      (resolve, reject) => {
        const tx = db.transaction('meta');
        const r = tx.objectStore('meta').get('binding');
        r.onsuccess = () => {
          const value = r.result as {
            accountId: string;
            installationId: string;
          };
          resolve({
            accountId: value.accountId,
            installationId: value.installationId,
          });
        };
        r.onerror = () => reject(r.error ?? new Error('IndexedDB read failed'));
        tx.oncomplete = () => db.close();
      },
    );
  });
  const payload: PushPayload = {
    version: 1,
    ...device,
    deliveryId: randomUUID(),
    eventId: randomUUID(),
    expiresAt: Date.now() + 300000,
    language: 'en',
  };
  const worker = context.serviceWorkers()[0]!;
  await worker.evaluate(() => {
    const scope = self as unknown as {
      registration: ServiceWorkerRegistration;
    };
    const shown: { title: string; body?: string; tag?: string }[] = [];
    scope.registration.showNotification = (
      title: string,
      options?: NotificationOptions,
    ) => {
      shown.push({ title, body: options?.body ?? '', tag: options?.tag ?? '' });
      return Promise.resolve();
    };
    Reflect.set(self, '__shown', shown);
  });
  const deliver = async (value: PushPayload) =>
    worker.evaluate(async (input) => {
      const pending: Promise<unknown>[] = [];
      const event = new Event('push');
      Object.defineProperty(event, 'data', { value: { json: () => input } });
      Object.defineProperty(event, 'waitUntil', {
        value: (promise: Promise<unknown>) => pending.push(promise),
      });
      self.dispatchEvent(event);
      await Promise.all(pending);
      return Reflect.get(self, '__shown') as {
        title: string;
        body: string;
        tag: string;
      }[];
    }, value);
  const shown = await deliver(payload);
  expect(shown).toEqual([
    {
      title: 'Orbit',
      body: 'You have an appointment reminder. Open Orbit for details.',
      tag: `orbit-${payload.deliveryId}`,
    },
  ]);
  expect(await deliver(payload)).toEqual(shown);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Sign out', exact: true })
    .click();
  await expect(page.locator('.account-identity')).not.toBeVisible();
  expect(await deliver({ ...payload, deliveryId: randomUUID() })).toEqual(
    shown,
  );
  const destination = await worker.evaluate(async (input) => {
    const scope = self as unknown as {
      clients: { openWindow: (url: string | URL) => Promise<null> };
    };
    let opened = '';
    scope.clients.openWindow = (url: string | URL) => {
      opened = String(url);
      return Promise.resolve(null);
    };
    const pending: Promise<unknown>[] = [];
    const event = new Event('notificationclick');
    Object.defineProperties(event, {
      notification: { value: { data: input, close() {} } },
      waitUntil: {
        value: (promise: Promise<unknown>) => pending.push(promise),
      },
    });
    self.dispatchEvent(event);
    await Promise.all(pending);
    return opened;
  }, payload);
  expect(destination).toBe('http://127.0.0.1:4179/#/today');
  await context.setOffline(false);
});
