import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { hash, argon2id } from 'argon2';
import type { RowDataPacket } from 'mysql2/promise';
import { fixture, user, Device, emailToken } from './helpers';
import { authService } from '../auth';
import { rows } from '../database';

void test('a login verified before a concurrent password reset cannot issue a session after the reset commits', async () => {
  const f = await fixture();
  const connection = await f.pool.getConnection();
  let pending: ReturnType<Device['response']> | undefined;
  try {
    const { account, device, email } = await user(f.app);
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM users WHERE id=? FOR UPDATE', [
      account.id,
    ]);
    const stale = new Device(f.app);
    pending = stale.response('auth/login', {
      email,
      password: 'Synthetic orbit passphrase!',
    });
    // Wait for the real login transaction, after Argon2 verification, to wait on our user lock.
    const deadline = Date.now() + 10_000;
    while (true) {
      const [waiting] = await rows<RowDataPacket & { count: string }>(
        f.pool,
        "SELECT COUNT(*) AS count FROM information_schema.processlist WHERE DB=? AND INFO LIKE 'SELECT%FROM users WHERE id=%FOR UPDATE'",
        [f.env.MYSQL_DATABASE],
      );
      if (Number(waiting?.count)) break;
      assert.ok(
        Date.now() < deadline,
        'Login did not reach its serialization lock',
      );
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const password = 'Synthetic changed password after reset!';
    const passwordHash = await hash(password, {
      type: argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    // The same user/password/session mutation as a valid reset, while the old login is in flight.
    await connection.execute('UPDATE users SET password_hash=? WHERE id=?', [
      passwordHash,
      account.id,
    ]);
    await connection.execute(
      'DELETE FROM notification_subscriptions WHERE user_id=?',
      [account.id],
    );
    await connection.execute('DELETE FROM sessions WHERE user_id=?', [
      account.id,
    ]);
    await connection.commit();
    const result = await pending;
    assert.equal(result.statusCode, 401);
    assert.deepEqual(result.json(), { code: 'invalid_credentials' });
    assert.equal((await stale.session()).account, null);
    assert.equal((await device.session()).account, null);
    assert.equal(
      (await rows(f.pool, 'SELECT token_hash FROM sessions')).length,
      0,
    );
    await stale.login(email, password);
    assert.equal((await stale.session()).account?.id, account.id);
  } finally {
    await connection.rollback();
    connection.release();
    await pending;
    await f.close();
  }
});

void test('simultaneous registration retries return the generic accepted response and create one complete account', async () => {
  const f = await fixture(undefined, undefined, undefined, {}, false);
  let stop: (() => Promise<void>) | undefined;
  try {
    const body = {
      email: `synthetic-registration-race-${randomUUID()}@example.test`,
      password: 'Synthetic orbit passphrase!',
    };
    const responses = await Promise.all(
      [new Device(f.app), new Device(f.app)].map((device) =>
        device.response('auth/register', body),
      ),
    );
    assert.deepEqual(
      responses.map((r) => r.statusCode),
      [202, 202],
    );
    assert.ok(responses.every((r) => r.body === '{"ok":true}'));
    assert.equal((await rows(f.pool, 'SELECT id FROM users')).length, 1);
    assert.equal(
      (await rows(f.pool, 'SELECT user_id FROM sync_heads')).length,
      1,
    );
    assert.equal(
      (
        await rows(
          f.pool,
          "SELECT request_id FROM verification_requests WHERE status='pending'",
        )
      ).length,
      1,
    );
    stop = authService(f.pool, f.env).startAccountMail();
    const token = await emailToken(body.email, 'verify');
    const device = new Device(f.app);
    await device.request('auth/verify', { token });
    assert.equal((await device.login(body.email)).verified, true);
  } finally {
    await stop?.();
    await f.close();
  }
});
