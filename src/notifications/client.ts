import {
  notificationConfigSchema,
  subscriptionSchema,
} from '../../shared/notifications';
import { ApiError, type ApiClient } from '../sync/api';
import { binding, disableBinding, notificationDb } from './device-db';
export const pushSupported = () =>
  typeof window !== 'undefined' &&
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  typeof PushManager !== 'undefined' &&
  typeof Notification !== 'undefined';
export async function revokePending(api: ApiClient, accountId: string) {
  const pending = await notificationDb.revocations
    .where('accountId')
    .equals(accountId)
    .toArray();
  for (const entry of pending) {
    await api.request('notifications/unsubscribe', {
      accountId,
      installationId: entry.installationId,
    });
    await notificationDb.revocations.delete(entry.key);
  }
}
/** Renew an existing consent/subscription, never request browser permission. */
export async function refreshNotifications(
  api: ApiClient,
  accountId: string,
  language: 'en' | 'it',
) {
  const current = await binding();
  if (!current.enabled || current.accountId !== accountId) return;
  if (!pushSupported()) {
    await disableBinding();
    return;
  }
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription || Notification.permission !== 'granted') {
    await disableBinding();
    return;
  }
  await api.session();
  await revokePending(api, accountId);
  await api.request(
    'notifications/subscribe',
    subscriptionSchema.parse({
      accountId,
      installationId: current.installationId,
      language,
      subscription: subscription.toJSON(),
    }),
  );
  await notificationDb.transaction('rw', notificationDb.meta, async () => {
    const latest = await notificationDb.meta.get('binding');
    if (
      latest?.enabled &&
      latest.accountId === accountId &&
      latest.installationId === current.installationId
    )
      await notificationDb.meta.put({ ...latest, language });
  });
}
export async function disableNotifications(
  api?: ApiClient,
  accountId?: string,
) {
  const previous = await binding();
  await disableBinding(); // Privacy is disabled locally before any network request.
  if (previous.enabled && pushSupported()) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const cleanup = async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        const latest = await binding();
        if (
          !latest.enabled &&
          latest.installationId === previous.installationId
        )
          await subscription?.unsubscribe();
      };
      // A browser's unavailable push service must not stall logout or account switching.
      await Promise.race([
        cleanup(),
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, 2000);
        }),
      ]);
    } catch {
      /* Server revocation remains durable. */
    } finally {
      clearTimeout(timer);
    }
  }
  if (api && accountId && navigator.onLine) {
    await api.session();
    await revokePending(api, accountId);
  }
}
export async function enableNotifications(
  api: ApiClient,
  accountId: string,
  language: 'en' | 'it',
  publicKey: string,
) {
  if (!pushSupported()) throw new ApiError('push_unsupported', 0);
  if (!navigator.onLine) throw new ApiError('push_offline', 0);
  if (!publicKey) throw new ApiError('push_not_configured', 503);
  // Must be the first asynchronous browser API called from the explicit user gesture.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new ApiError('push_permission_denied', 0);
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) throw new ApiError('push_worker_not_ready', 0);
  const current = await binding();
  if (current.accountId !== accountId)
    throw new ApiError('account_changed', 403);
  const bytes = Uint8Array.from(
    atob(publicKey.replaceAll('-', '+').replaceAll('_', '/')),
    (c) => c.charCodeAt(0),
  );
  let existing = await registration.pushManager.getSubscription();
  if (existing && !subscriptionMatchesKey(existing, publicKey)) {
    if (!(await existing.unsubscribe()))
      throw new ApiError('push_key_changed', 0);
    existing = null;
  }
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: bytes,
    }));
  await api.session();
  await revokePending(api, accountId);
  const input = subscriptionSchema.parse({
    accountId,
    installationId: current.installationId,
    language,
    subscription: subscription.toJSON(),
  });
  await api.request('notifications/subscribe', input);
  await notificationDb.transaction('rw', notificationDb.meta, async () => {
    const latest = await notificationDb.meta.get('binding');
    if (
      latest?.accountId !== accountId ||
      latest.installationId !== current.installationId
    )
      throw new Error('Account changed');
    await notificationDb.meta.put({ ...latest, enabled: true, language });
  });
}
export async function notificationConfig(api: ApiClient) {
  return notificationConfigSchema.parse(
    await api.request('notifications/config'),
  );
}

function subscriptionMatchesKey(
  subscription: PushSubscription,
  publicKey: string,
) {
  const storedKey = subscription.options?.applicationServerKey;
  // Older implementations may not expose the key. The server still verifies delivery.
  if (!storedKey) return true;
  const expected = Uint8Array.from(
    atob(publicKey.replaceAll('-', '+').replaceAll('_', '/')),
    (character) => character.charCodeAt(0),
  );
  const actual = new Uint8Array(storedKey);
  return (
    actual.length === expected.length &&
    actual.every((byte, index) => byte === expected[index])
  );
}

/** Recover a missing server registration before testing; never request new permission here. */
export async function testNotifications(
  api: ApiClient,
  accountId: string,
  language: 'en' | 'it',
) {
  if (!navigator.onLine) throw new ApiError('push_offline', 0);
  if (!pushSupported()) throw new ApiError('push_unsupported', 0);
  if (Notification.permission !== 'granted')
    throw new ApiError('push_permission_denied', 0);
  const current = await binding();
  if (!current.enabled || current.accountId !== accountId)
    throw new ApiError('push_not_enabled', 0);
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!registration?.active || !subscription)
    throw new ApiError('push_subscription_expired', 0);
  const config = await notificationConfig(api);
  if (!config.enabled) throw new ApiError('push_not_configured', 503);
  if (!subscriptionMatchesKey(subscription, config.publicKey))
    throw new ApiError('push_key_changed', 0);
  await refreshNotifications(api, accountId, language);
  const latest = await binding();
  if (
    !latest.enabled ||
    latest.accountId !== accountId ||
    latest.installationId !== current.installationId
  )
    throw new ApiError('account_changed', 403);
  await api.request('notifications/test', {
    accountId,
    installationId: latest.installationId,
  });
}
