import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { Device, emailToken, fixture } from './helpers';
import { authService, digest } from '../auth';
import { rows } from '../database';
import { config } from '../config';
import { createAccountMailSender } from '../mail';

async function until(check: () => Promise<boolean>) {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await check()) return;
    await delay(25);
  }
  assert.fail('Synthetic verification queue did not reach the expected state');
}

void test('registration stays uniform while verification mail is blocked, times out and retries after a restart', async () => {
  const credentials = {
    email: `synthetic-email-${randomUUID()}@example.test`,
    password: 'Synthetic orbit passphrase!',
  };
  const mailpit = createAccountMailSender(config());
  const offline = Error('Synthetic private SMTP response', {
    cause: credentials.email,
  });
  let release = () => {};
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  let started = false;
  let stop: (() => Promise<void>) | undefined;
  const f = await fixture(undefined, undefined, undefined, {}, false);
  try {
    const device = new Device(f.app);
    async function register(input: typeof credentials) {
      const started = performance.now();
      const response = await device.response('auth/register', input);
      assert.ok(
        performance.now() - started >= 240,
        'Accepted registrations use a common response window',
      );
      return response;
    }
    const accepted = await register(credentials);
    assert.equal(accepted.statusCode, 202);
    assert.deepEqual(accepted.json(), { ok: true });
    assert.equal(accepted.headers['set-cookie'], undefined);
    assert.equal(accepted.headers['cache-control'], 'no-store');
    assert.equal((await rows(f.pool, 'SELECT id FROM users')).length, 1);
    assert.equal(
      (await rows(f.pool, 'SELECT user_id FROM sync_heads')).length,
      1,
    );
    assert.equal(
      (await rows(f.pool, 'SELECT token_hash FROM email_tokens')).length,
      0,
    );

    stop = authService(f.pool, f.env, async () => {
      started = true;
      await blocked;
      throw Object.assign(offline, { code: 'ETIMEDOUT' });
    }).startAccountMail();
    await until(() => Promise.resolve(started));

    // Both responses must complete while delivery to the first address is still blocked.
    const replies = await Promise.all([
      register(credentials),
      register({
        ...credentials,
        password: 'Another valid passphrase!',
      }),
      register({
        ...credentials,
        email: `synthetic-email-${randomUUID()}@example.test`,
      }),
    ]);
    assert.ok(
      replies.every(
        (reply) => reply.statusCode === 202 && reply.body === accepted.body,
      ),
    );
    const pending = await rows(
      f.pool,
      'SELECT status,attempts FROM verification_requests',
    );
    assert.equal(pending.length, 2);
    assert.ok(
      pending.some((job) => job.status === 'sending' && job.attempts === 1),
    );
    release();
    await stop();
    stop = undefined;
    const retried = await rows(
      f.pool,
      'SELECT status,attempts FROM verification_requests WHERE address_hash=?',
      [digest(credentials.email)],
    );
    assert.deepEqual(retried, [{ status: 'pending', attempts: 1 }]);

    // Advance only the synthetic queue's next-attempt timestamp before restarting it.
    await f.pool.execute('UPDATE verification_requests SET next_attempt=0');
    stop = authService(f.pool, f.env, mailpit).startAccountMail();
    const token = await emailToken(credentials.email, 'verify');
    await device.request('auth/verify', { token });
    assert.equal(
      (await device.response('auth/verify', { token })).statusCode,
      400,
    );
    const verified = await register(credentials);
    assert.equal(verified.statusCode, accepted.statusCode);
    assert.equal(verified.body, accepted.body);
    await until(
      async () =>
        (
          await rows(
            f.pool,
            'SELECT email FROM verification_requests WHERE email IS NOT NULL',
          )
        ).length === 0,
    );

    for (let i = 0; i < 10; i++) {
      const response = await device.response('auth/register', credentials);
      assert.equal(response.statusCode, i < 5 ? 202 : 429);
    }
    assert.equal((await rows(f.pool, 'SELECT id FROM users')).length, 2);
    assert.equal(
      (
        await rows(
          f.pool,
          'SELECT token_hash FROM email_tokens WHERE token_hash=?',
          [digest(token)],
        )
      ).length,
      0,
    );
    assert.equal(
      (await new Device(f.app).response('auth/resend', {})).statusCode,
      401,
    );
  } finally {
    release();
    await stop?.();
    await f.close();
  }
});

void test('a signed-in resend keeps actionable failure feedback and verification consumes both pending links', async () => {
  const email = `synthetic-resend-${randomUUID()}@example.test`;
  const mailpit = createAccountMailSender(config());
  let fail = false;
  const f = await fixture(undefined, undefined, async (message) => {
    if (fail)
      throw Object.assign(new Error('Synthetic SMTP unavailable'), {
        code: 'ECONNECTION',
      });
    await mailpit(message);
  });
  try {
    const device = new Device(f.app);
    await device.request('auth/register', {
      email,
      password: 'Synthetic orbit passphrase!',
    });
    const first = await emailToken(email, 'verify');
    await device.login(email);
    fail = true;
    const response = await device.response('auth/resend', {});
    assert.equal(response.statusCode, 503);
    assert.deepEqual(response.json(), { code: 'email_delivery_failed' });
    fail = false;
    await device.request('auth/resend', {});
    const second = await emailToken(email, 'verify', first);
    assert.notEqual(first, second);
    await device.request('auth/verify', { token: first });
    assert.equal(
      (await device.response('auth/verify', { token: second })).statusCode,
      400,
    );
    assert.equal(
      (await device.response('auth/verify', { token: first })).statusCode,
      400,
    );
  } finally {
    await f.close();
  }
});
