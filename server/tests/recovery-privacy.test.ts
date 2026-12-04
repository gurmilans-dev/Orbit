import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { fixture, Device } from './helpers';
import { rows } from '../database';
import { authService } from '../auth';
import {
  enqueueRecovery,
  processRecovery,
  recoveryQueueCapacity,
} from '../recovery';

async function until(check: () => Promise<boolean>, timeout = 5000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error('Synthetic recovery condition not reached');
}

void test('known/unknown recovery replies are identical while SMTP is blocked or failing; queued delivery retries privately', async () => {
  let failing = false;
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  const messages: string[] = [];
  let started = false;
  const f = await fixture(undefined, undefined, async (message) => {
    if (failing) {
      started = true;
      await blocked;
      throw Object.assign(new Error('Private recipient/token/SMTP response'), {
        code: 'EAUTH',
      });
    }
    messages.push(message.text);
  });
  try {
    const device = new Device(f.app);
    const email = 'synthetic-private-recovery@example.test';
    await device.request('auth/register', {
      email,
      password: 'Synthetic orbit passphrase!',
    });
    await until(() => Promise.resolve(messages.length === 1));
    failing = true;
    const known = await device.response('auth/forgot', { email });
    assert.equal(known.statusCode, 202);
    await until(() => Promise.resolve(started));
    // This must finish even though delivery to the registered address is still blocked.
    const unknown = await new Device(f.app).response('auth/forgot', {
      email: 'absent-private-recovery@example.test',
    });
    assert.equal(unknown.statusCode, known.statusCode);
    assert.equal(unknown.body, known.body);
    assert.equal(
      unknown.headers['cache-control'],
      known.headers['cache-control'],
    );
    assert.deepEqual(known.json(), { ok: true });
    release();
    await until(
      async () =>
        (
          await rows<RowDataPacket & { attempts: number; status: string }>(
            f.pool,
            'SELECT attempts,status FROM recovery_requests WHERE email=?',
            [email],
          )
        )[0]?.status === 'pending',
    );
    assert.equal(messages.length, 1);
    const whileFailing = await device.response('auth/forgot', { email });
    assert.equal(whileFailing.statusCode, 202);
    assert.equal(whileFailing.body, known.body);
    failing = false;
    await f.pool.execute(
      'UPDATE recovery_requests SET next_attempt=0 WHERE email=?',
      [email],
    );
    await until(() =>
      Promise.resolve(messages.some((text) => /reset=[a-f0-9]{64}/.test(text))),
    );
    const token = messages
      .find((text) => text.includes('reset='))
      ?.match(/reset=([a-f0-9]{64})/)?.[1];
    assert.ok(token);
    const stored = await rows<RowDataPacket & { token_hash: string }>(
      f.pool,
      "SELECT token_hash FROM email_tokens WHERE purpose='reset'",
    );
    assert.equal(
      stored[0]?.token_hash,
      createHash('sha256').update(token).digest('hex'),
    );
    await until(
      async () =>
        (
          await rows(
            f.pool,
            "SELECT address_hash FROM recovery_requests WHERE status<>'done'",
          )
        ).length === 0,
    );
    const queue = await rows(f.pool, 'SELECT * FROM recovery_requests');
    assert.equal(queue.length, 2);
    assert.ok(queue.every((row) => row.email === null));
    assert.ok(!JSON.stringify(queue).includes(token));
    assert.equal(
      (
        await device.response('auth/reset', {
          token,
          password: 'Another synthetic passphrase!',
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (
        await device.response('auth/reset', {
          token,
          password: 'Another synthetic passphrase!',
        })
      ).statusCode,
      400,
    );
  } finally {
    release();
    await f.close();
  }
});

void test('durable recovery claims survive restart, serialize workers, reclaim a lease, and expire without late email', async () => {
  const f = await fixture(undefined, undefined, undefined, {}, false);
  try {
    const email = 'synthetic-worker-recovery@example.test';
    const now = Date.now();
    await enqueueRecovery(f.pool, email, now);
    let finish!: () => void;
    const wait = new Promise<void>((resolve) => {
      finish = resolve;
    });
    let sends = 0;
    const pending = processRecovery(
      f.pool,
      async () => {
        sends++;
        await wait;
      },
      now,
    );
    await until(
      async () =>
        (
          await rows(
            f.pool,
            "SELECT address_hash FROM recovery_requests WHERE status='sending'",
          )
        ).length === 1,
    );
    assert.equal(
      await processRecovery(
        f.pool,
        () => {
          sends++;
          return Promise.resolve();
        },
        now,
      ),
      false,
    );
    // Simulate a crashed worker's lease. The stale worker must not acknowledge the new lease.
    await f.pool.execute('UPDATE recovery_requests SET lease_until=0');
    assert.equal(
      await processRecovery(
        f.pool,
        () => {
          sends++;
          return Promise.resolve();
        },
        now + 1,
      ),
      true,
    );
    finish();
    await pending;
    assert.equal(sends, 2); // SMTP can be at-least-once after a process crash.
    const [done] = await rows<
      RowDataPacket & { status: string; email: string | null }
    >(f.pool, 'SELECT status,email FROM recovery_requests');
    assert.equal(done?.status, 'done');
    assert.equal(done?.email, null);
    await enqueueRecovery(f.pool, 'synthetic-last-crash@example.test', now);
    await f.pool.execute(
      "UPDATE recovery_requests SET status='sending',attempts=5,lease_token=?,lease_until=0 WHERE email=?",
      [randomUUID(), 'synthetic-last-crash@example.test'],
    );
    assert.equal(
      await processRecovery(
        f.pool,
        () => Promise.reject(new Error('Must not send a sixth attempt')),
        now,
      ),
      false,
    );
    assert.equal(
      (
        await rows(
          f.pool,
          'SELECT email FROM recovery_requests WHERE email IS NOT NULL',
        )
      ).length,
      0,
    );
    await enqueueRecovery(
      f.pool,
      'synthetic-expired-recovery@example.test',
      now,
    );
    assert.equal(
      await processRecovery(
        f.pool,
        () => Promise.reject(new Error('Must not send expired request')),
        now + 31 * 60_000,
      ),
      false,
    );
    assert.equal(
      (
        await rows(
          f.pool,
          "SELECT address_hash FROM recovery_requests WHERE status<>'done'",
        )
      ).length,
      0,
    );
  } finally {
    await f.close();
  }
});

void test('recovery retries are bounded, request cooldown/hour limits apply across IPs, and no recipient is retained after exhaustion', async () => {
  const f = await fixture(undefined, undefined, undefined, {}, false);
  try {
    const email = 'synthetic-throttled-recovery@example.test';
    const now = Date.now();
    await enqueueRecovery(f.pool, email, now);
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal(
        await processRecovery(
          f.pool,
          () => Promise.reject(new Error('Synthetic SMTP outage')),
          now + attempt * 300_000,
        ),
        true,
      );
      // Bypass elapsed retry time only in this isolated fixture.
      await f.pool.execute('UPDATE recovery_requests SET next_attempt=0');
    }
    const [done] = await rows<
      RowDataPacket & { attempts: number; email: string | null; status: string }
    >(f.pool, 'SELECT attempts,email,status FROM recovery_requests');
    assert.equal(done?.attempts, 5);
    assert.equal(done?.status, 'done');
    assert.equal(done?.email, null);
    assert.equal(
      await processRecovery(f.pool, async () => {}, now + 20 * 60_000),
      false,
    );
    for (let i = 0; i < 2; i++) {
      await enqueueRecovery(f.pool, email, now + (i + 1) * 61_000);
      await processRecovery(f.pool, async () => {}, now + (i + 1) * 61_000);
    }
    await enqueueRecovery(f.pool, email, now + 190_000);
    const [limited] = await rows<
      RowDataPacket & { requests: number; status: string }
    >(f.pool, 'SELECT requests,status FROM recovery_requests');
    assert.equal(limited?.requests, 3);
    assert.equal(limited?.status, 'done');
    await enqueueRecovery(f.pool, email, now + 3_600_001);
    assert.equal(
      (
        await rows(
          f.pool,
          'SELECT email FROM recovery_requests WHERE email=?',
          [email],
        )
      ).length,
      1,
    );
    const a = new Device(f.app);
    const b = new Device(f.app);
    assert.equal((await a.response('auth/forgot', { email })).statusCode, 202);
    assert.equal((await b.response('auth/forgot', { email })).statusCode, 202);
    assert.equal(
      (await rows(f.pool, 'SELECT address_hash FROM recovery_requests')).length,
      1,
    );
  } finally {
    await f.close();
  }
});

void test('queue capacity is bounded under concurrent anonymous requests and expires safely without checking account existence', async () => {
  const f = await fixture(undefined, undefined, undefined, {}, false);
  try {
    const now = Date.now();
    const params: (string | number)[] = [];
    const values = Array.from({ length: recoveryQueueCapacity - 1 }, (_, i) => {
      const email = `synthetic-queue-${i}@example.test`;
      params.push(
        createHash('sha256').update(email).digest('hex'),
        email,
        randomUUID(),
        'pending',
        now,
        now,
        now + 1_800_000,
        now,
      );
      return '(?,?,?,?,?,?,?,?)';
    });
    await f.pool.execute(
      `INSERT INTO recovery_requests (address_hash,email,request_id,status,window_start,requested_at,expires_at,next_attempt) VALUES ${values.join(',')}`,
      params,
    );
    const attempts = await Promise.all(
      ['one', 'two', 'three'].map((n) =>
        new Device(f.app).response('auth/forgot', {
          email: `synthetic-full-${n}@example.test`,
        }),
      ),
    );
    assert.equal(attempts.filter((r) => r.statusCode === 202).length, 1);
    assert.equal(attempts.filter((r) => r.statusCode === 429).length, 2);
    assert.equal(
      (await rows(f.pool, 'SELECT address_hash FROM recovery_requests')).length,
      recoveryQueueCapacity,
    );
    await f.pool.execute(
      'UPDATE recovery_requests SET expires_at=0,window_start=0',
    );
    assert.equal(
      (
        await new Device(f.app).response('auth/forgot', {
          email: 'synthetic-new-slot@example.test',
        })
      ).statusCode,
      202,
    );
    assert.equal(
      (await rows(f.pool, 'SELECT address_hash FROM recovery_requests')).length,
      1,
    );
  } finally {
    await f.close();
  }
});

void test('restart resumes a durable request through the actual account sender and erases its address on completion', async () => {
  const messages: string[] = [];
  const sender = (message: { text: string }) => {
    messages.push(message.text);
    return Promise.resolve();
  };
  const f = await fixture(undefined, undefined, sender, {}, false);
  let stop: (() => Promise<void>) | undefined;
  try {
    const email = 'synthetic-restart-recovery@example.test';
    await new Device(f.app).request('auth/register', {
      email,
      password: 'Synthetic orbit passphrase!',
    });
    await enqueueRecovery(f.pool, email);
    // A new service instance represents the API restarting after an accepted request.
    stop = authService(f.pool, f.env, sender).startAccountMail();
    await until(() => Promise.resolve(messages.length === 2));
    assert.ok(messages.some((text) => /reset=[a-f0-9]{64}/.test(text)));
    await stop();
    stop = undefined;
    assert.equal(
      (await rows(f.pool, 'SELECT email FROM recovery_requests'))[0]?.email,
      null,
    );
  } finally {
    await stop?.();
    await f.close();
  }
});
