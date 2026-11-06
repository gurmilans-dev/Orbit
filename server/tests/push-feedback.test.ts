import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import webpush from 'web-push';
import { fixture, user, Device } from './helpers';
import { rows } from '../database';
import { pushFailureCategory } from '../push-transport';

void test('push tests distinguish provider rejection, outages, stale subscriptions and transport failures', async () => {
  const keys = webpush.generateVAPIDKeys();
  let status = 201;
  let fail = false;
  const f = await fixture(undefined, {
    ...keys,
    sender: () => {
      if (fail)
        return Promise.reject(
          new Error('Synthetic private transport response'),
        );
      return Promise.resolve(status);
    },
  });
  try {
    const owner = await user(f.app);
    for (const [providerStatus, code] of [
      [401, 'push_auth_failed'],
      [403, 'push_auth_failed'],
      [429, 'push_provider_rate_limited'],
      [503, 'push_service_unavailable'],
      [400, 'push_delivery_failed'],
      [410, 'push_subscription_expired'],
      [404, 'push_subscription_expired'],
    ] as const) {
      const device = new Device(f.app);
      await device.login(owner.email);
      const installationId = randomUUID();
      await device.request('notifications/subscribe', {
        accountId: owner.account.id,
        installationId,
        language: 'it',
        subscription: {
          endpoint: `https://push.example.test/${installationId}`,
          keys: {
            p256dh: keys.publicKey,
            auth: randomBytes(16).toString('base64url'),
          },
        },
      });
      status = providerStatus;
      const response = await device.response('notifications/test', {
        accountId: owner.account.id,
        installationId,
      });
      assert.deepEqual(response.json(), { code });
      assert.ok(response.statusCode >= 400);
      assert.equal(
        (
          await rows(
            f.pool,
            'SELECT installation_id FROM notification_subscriptions WHERE installation_id=?',
            [installationId],
          )
        ).length,
        providerStatus === 404 || providerStatus === 410 ? 0 : 1,
      );
      fail = true;
      if (providerStatus === 403) {
        const failed = await device.response('notifications/test', {
          accountId: owner.account.id,
          installationId,
        });
        assert.deepEqual(failed.json(), { code: 'push_transport_failed' });
      }
      fail = false;
    }
  } finally {
    await f.close();
  }
});

void test('a stale test response cannot delete a replacement browser subscription', async () => {
  const keys = webpush.generateVAPIDKeys();
  const f = await fixture(undefined, {
    ...keys,
    sender: async (subscription, payload) => {
      const replacement = {
        ...subscription,
        endpoint: 'https://push.example.test/replacement',
      };
      await f.pool.execute(
        'UPDATE notification_subscriptions SET subscription=? WHERE installation_id=?',
        [JSON.stringify(replacement), payload.installationId],
      );
      return 410;
    },
  });
  try {
    const owner = await user(f.app);
    const installationId = randomUUID();
    await owner.device.request('notifications/subscribe', {
      accountId: owner.account.id,
      installationId,
      language: 'en',
      subscription: {
        endpoint: 'https://push.example.test/old',
        keys: {
          p256dh: keys.publicKey,
          auth: randomBytes(16).toString('base64url'),
        },
      },
    });
    const result = await owner.device.response('notifications/test', {
      accountId: owner.account.id,
      installationId,
    });
    assert.deepEqual(result.json(), { code: 'push_subscription_expired' });
    assert.equal(
      (
        await rows(
          f.pool,
          'SELECT installation_id FROM notification_subscriptions WHERE installation_id=?',
          [installationId],
        )
      ).length,
      1,
    );
  } finally {
    await f.close();
  }
});

void test('only known provider categories are retained from private response bodies', () => {
  assert.equal(
    pushFailureCategory('{"reason":"VapidPkHashMismatch","private":"secret"}'),
    'VapidPkHashMismatch',
  );
  assert.equal(
    pushFailureCategory('<h1>UnauthorizedRegistration</h1>'),
    'UnauthorizedRegistration',
  );
  assert.equal(
    pushFailureCategory(
      'a private address, endpoint or arbitrary provider message',
    ),
    'unclassified',
  );
});
