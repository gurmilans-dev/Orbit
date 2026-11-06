import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RowDataPacket } from 'mysql2/promise';
import { Device, fixture } from './helpers';
import { rows } from '../database';
import type { AccountMailSender } from '../mail';

void test('failed email delivery preserves one account and registration retry recovers without exposing another account', async () => {
  let fail = true;
  const delivered: Parameters<AccountMailSender>[0][] = [];
  const f = await fixture(undefined, undefined, (message) => {
    if (fail)
      throw Object.assign(
        new Error('Private SMTP response must not reach the client'),
        { code: 'EAUTH' },
      );
    delivered.push(message);
    return Promise.resolve();
  });
  try {
    const device = new Device(f.app);
    const credentials = {
      email: 'synthetic-email-retry@example.test',
      password: 'Synthetic orbit passphrase!',
    };
    const rejected = await device.response('auth/register', credentials);
    assert.equal(rejected.statusCode, 503);
    assert.deepEqual(rejected.json(), { code: 'email_delivery_failed' });
    const users = await rows<RowDataPacket & { id: string; verified: number }>(
      f.pool,
      'SELECT id,verified FROM users',
    );
    assert.equal(users.length, 1);
    assert.equal(users[0]?.verified, 0);
    assert.equal(delivered.length, 0);

    fail = false;
    // Do not let someone who knows only the email trigger a resend or discover its status.
    assert.equal(
      (
        await device.response('auth/register', {
          ...credentials,
          password: 'Another valid password!',
        })
      ).statusCode,
      202,
    );
    assert.equal(delivered.length, 0);
    const retried = await device.response('auth/register', credentials);
    assert.equal(retried.statusCode, 202);
    assert.deepEqual(retried.json(), { ok: true });
    assert.equal(delivered.length, 1);
    assert.equal((await rows(f.pool, 'SELECT id FROM users')).length, 1);
    const token = delivered[0]?.text.match(/verify=([a-f0-9]{64})/)?.[1];
    assert.ok(token);
    assert.equal(
      (await device.response('auth/verify', { token })).statusCode,
      200,
    );
    assert.equal(
      (await device.response('auth/register', credentials)).statusCode,
      202,
    );
    assert.equal(delivered.length, 1);
  } finally {
    await f.close();
  }
});

void test('resend reports SMTP failure, remains retryable and keeps verification single use', async () => {
  let fail = false;
  const delivered: Parameters<AccountMailSender>[0][] = [];
  const f = await fixture(undefined, undefined, (message) => {
    if (fail)
      throw Object.assign(new Error('Synthetic timeout'), {
        code: 'ETIMEDOUT',
      });
    delivered.push(message);
    return Promise.resolve();
  });
  try {
    const device = new Device(f.app);
    const email = 'synthetic-resend@example.test';
    await device.request('auth/register', {
      email,
      password: 'Synthetic orbit passphrase!',
    });
    await device.login(email);
    fail = true;
    const response = await device.response('auth/resend', {});
    assert.equal(response.statusCode, 503);
    assert.deepEqual(response.json(), { code: 'email_delivery_failed' });
    fail = false;
    await device.request('auth/resend', {});
    assert.equal(delivered.length, 2);
    const token = delivered[1]?.text.match(/verify=([a-f0-9]{64})/)?.[1];
    assert.ok(token);
    await device.request('auth/verify', { token });
    assert.equal(
      (await device.response('auth/verify', { token })).statusCode,
      400,
    );
  } finally {
    await f.close();
  }
});
