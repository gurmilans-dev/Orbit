import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiClient } from '../sync/api';
import { bindAccount, binding, notificationDb } from './device-db';
import {
  disableNotifications,
  enableNotifications,
  refreshNotifications,
  testNotifications,
} from './client';

const nativeServiceWorker = Object.getOwnPropertyDescriptor(
  navigator,
  'serviceWorker',
);
beforeEach(async () => {
  await notificationDb.open();
  await notificationDb.meta.clear();
  await notificationDb.revocations.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (nativeServiceWorker)
    Object.defineProperty(navigator, 'serviceWorker', nativeServiceWorker);
  else Reflect.deleteProperty(navigator, 'serviceWorker');
});
function browser(permission: NotificationPermission = 'granted') {
  const getRegistration = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration },
  });
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('PushManager', class {});
  const requestPermission = vi.fn().mockResolvedValue(permission);
  vi.stubGlobal('Notification', { permission, requestPermission });
  return { getRegistration, requestPermission };
}
it('guest login cleanup never touches an unsupported native push service', async () => {
  const { getRegistration } = browser();
  await disableNotifications();
  expect(getRegistration).not.toHaveBeenCalled();
  expect((await binding()).enabled).toBe(false);
});
it('denied explicit consent never creates a subscription or contacts the API', async () => {
  const { getRegistration, requestPermission } = browser('denied');
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  const api = new ApiClient();
  const request = vi.spyOn(api, 'request');
  await expect(
    enableNotifications(api, accountId, 'en', 'synthetic-key'),
  ).rejects.toThrow('permission');
  expect(requestPermission).toHaveBeenCalledOnce();
  expect(getRegistration).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
  expect((await binding()).enabled).toBe(false);
});
it('enabling before the app worker is installed fails promptly instead of waiting indefinitely', async () => {
  browser();
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  const api = new ApiClient();
  const request = vi.spyOn(api, 'request');
  await expect(
    enableNotifications(api, accountId, 'en', 'synthetic-key'),
  ).rejects.toMatchObject({ code: 'push_worker_not_ready' });
  expect(request).not.toHaveBeenCalled();
  expect((await binding()).enabled).toBe(false);
});

it('a test renews an existing device on the server before sending without requesting permission', async () => {
  const { getRegistration, requestPermission } = browser();
  getRegistration.mockResolvedValue({
    active: {},
    pushManager: {
      getSubscription: () =>
        Promise.resolve({
          toJSON: () => ({
            endpoint: 'https://push.example.test/synthetic',
            keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
          }),
        }),
    },
  });
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  await notificationDb.meta.put({ ...(await binding()), enabled: true });
  const api = new ApiClient();
  vi.spyOn(api, 'session').mockResolvedValue({
    account: { id: accountId, email: 'synthetic@example.test', verified: true },
    csrf: 'a'.repeat(64),
  });
  const request = vi
    .spyOn(api, 'request')
    .mockImplementation((path) =>
      Promise.resolve(
        path === 'notifications/config'
          ? { enabled: true, publicKey: 'synthetic-key' }
          : { ok: true },
      ),
    );
  await testNotifications(api, accountId, 'it');
  expect(request.mock.calls.map(([path]) => path)).toEqual([
    'notifications/config',
    'notifications/subscribe',
    'notifications/test',
  ]);
  expect(requestPermission).not.toHaveBeenCalled();
});

it('a changed application-server key is identified before sending a doomed test', async () => {
  const { getRegistration, requestPermission } = browser();
  getRegistration.mockResolvedValue({
    active: {},
    pushManager: {
      getSubscription: () =>
        Promise.resolve({
          options: { applicationServerKey: new Uint8Array([1, 2]).buffer },
        }),
    },
  });
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  await notificationDb.meta.put({ ...(await binding()), enabled: true });
  const api = new ApiClient();
  const request = vi.spyOn(api, 'request').mockResolvedValue({
    enabled: true,
    publicKey: btoa(String.fromCharCode(3, 4)),
  });
  await expect(testNotifications(api, accountId, 'it')).rejects.toMatchObject({
    code: 'push_key_changed',
  });
  expect(request.mock.calls.map(([path]) => path)).toEqual([
    'notifications/config',
  ]);
  expect(requestPermission).not.toHaveBeenCalled();
});

it('explicit re-enabling replaces a browser subscription made with an older VAPID key', async () => {
  const { getRegistration } = browser();
  const unsubscribe = vi.fn().mockResolvedValue(true);
  const subscribe = vi.fn().mockResolvedValue({
    toJSON: () => ({
      endpoint: 'https://push.example.test/replacement',
      keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
    }),
  });
  getRegistration.mockResolvedValue({
    active: {},
    pushManager: {
      getSubscription: () =>
        Promise.resolve({
          options: { applicationServerKey: new Uint8Array([1, 2]).buffer },
          unsubscribe,
        }),
      subscribe,
    },
  });
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  const api = new ApiClient();
  vi.spyOn(api, 'session').mockResolvedValue({
    account: { id: accountId, email: 'synthetic@example.test', verified: true },
    csrf: 'a'.repeat(64),
  });
  vi.spyOn(api, 'request').mockResolvedValue({ ok: true });
  await enableNotifications(
    api,
    accountId,
    'en',
    btoa(String.fromCharCode(3, 4)),
  );
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(subscribe).toHaveBeenCalledOnce();
  expect((await binding()).enabled).toBe(true);
});
it('offline disabling commits the privacy binding even when the native service hangs', async () => {
  const { getRegistration } = browser();
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  await notificationDb.meta.put({ ...(await binding()), enabled: true });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  getRegistration.mockReturnValue(new Promise(() => {}));
  const disabling = disableNotifications();
  await vi.waitFor(async () => expect((await binding()).enabled).toBe(false));
  await vi.advanceTimersByTimeAsync(2100);
  await disabling;
  expect(await notificationDb.revocations.count()).toBe(1);
});
it('a missing native subscription revokes the local enabled state without another permission prompt', async () => {
  const { requestPermission } = browser();
  const accountId = crypto.randomUUID();
  await bindAccount(accountId);
  await notificationDb.meta.put({ ...(await binding()), enabled: true });
  await refreshNotifications(new ApiClient(), accountId, 'it');
  expect((await binding()).enabled).toBe(false);
  expect(await notificationDb.revocations.count()).toBe(1);
  expect(requestPermission).not.toHaveBeenCalled();
});
