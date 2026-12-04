import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { request as httpRequest, type ClientRequest } from 'node:http';
import { performance } from 'node:perf_hooks';
import type { RowDataPacket } from 'mysql2/promise';
import { fixture, user, Device } from './helpers';
import { rows } from '../database';
import { jsonBytes } from '../account-budgets';
import { passwordWork } from '../password-work';
import { HttpError } from '../errors';
import { migrate } from '../migrate';
import { authService } from '../auth';
import { enqueueRecovery } from '../recovery';
import {
  emptySnapshot,
  type Mutation,
  type PushGroup,
  type PushResult,
} from '../../shared/contracts';
import { calendarEventSchema, taskSchema } from '../../shared/domain';

const task = (description?: string) =>
  taskSchema.parse({
    id: randomUUID(),
    title: 'Synthetic budget task',
    description,
    status: 'open',
    priority: 'none',
    createdAt: '2026-10-26T12:00:00.000Z',
    updatedAt: '2026-10-26T12:00:00.000Z',
  });
const mutation = (value: ReturnType<typeof task>): Mutation => ({
  collection: 'tasks',
  key: value.id,
  baseRevision: '0',
  before: null,
  after: value,
});
const group = (mutations: Mutation[]): PushGroup => ({
  operationId: randomUUID(),
  mutations,
});
const push = (device: Device, accountId: string, value: PushGroup) =>
  device.response('sync/push', {
    accountId,
    timeZone: 'Europe/Rome',
    group: value,
  });
async function counts(
  f: Awaited<ReturnType<typeof fixture>>,
  accountId: string,
) {
  const [row] = await rows<RowDataPacket>(
    f.pool,
    `SELECT
    (SELECT sequence FROM sync_heads WHERE user_id=?) AS sequence,
    (SELECT COUNT(*) FROM domain_records WHERE user_id=?) AS records,
    (SELECT COUNT(*) FROM operations WHERE user_id=?) AS operations,
    (SELECT COUNT(*) FROM change_groups WHERE user_id=?) AS changes,
    (SELECT COUNT(*) FROM sync_conflicts WHERE user_id=?) AS conflicts`,
    Array.from({ length: 5 }, () => accountId),
  );
  return row;
}

void test('anonymous sync is rejected before parsing a bulk body; wrong-account uploads cannot spend another account budget', async () => {
  const f = await fixture(undefined, undefined, undefined, {
    SYNC_MAX_REQUEST_BYTES: 16_384,
  });
  try {
    const anonymous = new Device(f.app);
    const rejected = await push(
      anonymous,
      randomUUID(),
      group([mutation(task('é'.repeat(10_000)))]),
    );
    assert.equal(rejected.statusCode, 401);
    const { device, account } = await user(f.app);
    const other = await user(f.app);
    const wrong = await push(
      device,
      other.account.id,
      group([mutation(task())]),
    );
    assert.equal(wrong.statusCode, 403);
    assert.equal(
      (
        await rows(
          f.pool,
          'SELECT user_id FROM account_request_budgets WHERE user_id=?',
          [other.account.id],
        )
      ).length,
      0,
    );
    const tooLarge = await push(
      device,
      account.id,
      group([mutation(task('é'.repeat(10_000)))]),
    );
    assert.equal(tooLarge.statusCode, 413);
    assert.deepEqual(tooLarge.json(), { code: 'payload_too_large' });
  } finally {
    await f.close();
  }
});

void test('account request limits serialize concurrent devices/IPs, return Retry-After, and recover after the window', async () => {
  const f = await fixture(undefined, undefined, undefined, {
    ACCOUNT_REQUESTS_PER_MINUTE: 10,
  });
  try {
    const { device, account } = await user(f.app);
    const devices = Array.from({ length: 12 }, () => {
      const d = new Device(f.app);
      d.cookie = device.cookie;
      return d;
    });
    const responses = await Promise.all(
      devices.map((d) => d.response(`sync/bootstrap?accountId=${account.id}`)),
    );
    assert.equal(responses.filter((r) => r.statusCode === 200).length, 10);
    assert.equal(responses.filter((r) => r.statusCode === 429).length, 2);
    for (const r of responses.filter((r) => r.statusCode === 429)) {
      assert.deepEqual(r.json(), { code: 'too_many_requests' });
      assert.equal(r.headers['retry-after'], '60');
    }
    await f.pool.execute(
      'UPDATE account_request_budgets SET window_start=window_start-61000',
    );
    assert.equal(
      (await device.response(`sync/bootstrap?accountId=${account.id}`))
        .statusCode,
      200,
    );
  } finally {
    await f.close();
  }
});

void test('record quotas remain atomic under two concurrent devices and rejected operation IDs can retry after capacity is freed', async () => {
  const f = await fixture(undefined, undefined, undefined, {
    ACCOUNT_MAX_RECORDS: 2,
  });
  try {
    const { device, account, email } = await user(f.app);
    const second = new Device(f.app);
    await second.login(email);
    const seed = task();
    assert.equal(
      (await push(device, account.id, group([mutation(seed)]))).statusCode,
      200,
    );
    const requests = [group([mutation(task())]), group([mutation(task())])];
    const results = await Promise.all(
      requests.map((g, i) => push(i ? second : device, account.id, g)),
    );
    assert.equal(results.filter((r) => r.statusCode === 200).length, 1);
    const rejectedIndex = results.findIndex((r) => r.statusCode === 413);
    assert.notEqual(rejectedIndex, -1);
    assert.deepEqual(results[rejectedIndex]!.json(), {
      code: 'account_data_limit',
    });
    const baseline = await counts(f, account.id);
    assert.equal(Number(baseline?.records), 2);
    assert.equal(Number(baseline?.operations), 2);
    const deleted = await push(
      device,
      account.id,
      group([
        { ...mutation(seed), baseRevision: '1', before: seed, after: null },
      ]),
    );
    assert.equal(deleted.statusCode, 200);
    const retried = await push(device, account.id, requests[rejectedIndex]!);
    assert.equal(retried.statusCode, 200);
    assert.equal(retried.json<PushResult>().status, 'applied');
  } finally {
    await f.close();
  }
});

void test('UTF-8 payload budgets accept the exact boundary and reject edits/backups without changing existing data', async () => {
  const f = await fixture();
  try {
    const { device, account } = await user(f.app);
    const seed = task('è'.repeat(600));
    f.env.ACCOUNT_MAX_DATA_BYTES = jsonBytes(seed);
    assert.equal(
      (await push(device, account.id, group([mutation(seed)]))).statusCode,
      200,
    );
    const baseline = await counts(f, account.id);
    const changed = { ...seed, description: `${seed.description}è` };
    const rejected = await push(
      device,
      account.id,
      group([{ ...mutation(changed), baseRevision: '1', before: seed }]),
    );
    assert.equal(rejected.statusCode, 413);
    const data = emptySnapshot();
    data.tasks = [changed];
    const restore = await device.response('sync/replace', {
      accountId: account.id,
      expectedCursor: '1',
      operationId: randomUUID(),
      timeZone: 'Europe/Rome',
      data,
    });
    assert.equal(restore.statusCode, 413);
    assert.deepEqual(await counts(f, account.id), baseline);
    const boot = await device.response(
      `sync/bootstrap?accountId=${account.id}`,
    );
    assert.equal(boot.statusCode, 200);
    assert.equal(
      boot.json<{ records: { value: { description: string } }[] }>().records[0]
        ?.value.description,
      seed.description,
    );
  } finally {
    await f.close();
  }
});

void test('tombstones count toward the identity budget and cannot be bypassed by deleting and recreating UUIDs', async () => {
  const f = await fixture(undefined, undefined, undefined, {
    ACCOUNT_MAX_RECORD_KEYS: 2,
  });
  try {
    const { device, account } = await user(f.app);
    const seed = task();
    await push(device, account.id, group([mutation(seed)]));
    await push(
      device,
      account.id,
      group([
        { ...mutation(seed), baseRevision: '1', before: seed, after: null },
      ]),
    );
    await push(device, account.id, group([mutation(task())]));
    const baseline = await counts(f, account.id);
    assert.equal(
      (await push(device, account.id, group([mutation(task())]))).statusCode,
      413,
    );
    assert.deepEqual(await counts(f, account.id), baseline);
    const stale = await push(device, account.id, group([mutation(seed)]));
    assert.equal(stale.json<PushResult>().status, 'conflict');
  } finally {
    await f.close();
  }
});

void test('history exhaustion after reminder writes rolls back schedules, domain rows, feed, budget and acknowledgement', async () => {
  const f = await fixture();
  try {
    const { device, account } = await user(f.app);
    const event = calendarEventSchema.parse({
      id: randomUUID(),
      title: 'Synthetic transactional reminder',
      startsAt: '2026-11-04T09:00:00.000Z',
      endsAt: '2026-11-04T10:00:00.000Z',
      timeZone: 'Europe/Rome',
      reminders: [{ id: randomUUID(), minutesBefore: 15 }],
      createdAt: '2026-10-26T12:00:00.000Z',
      updatedAt: '2026-10-26T12:00:00.000Z',
    });
    const g = group([
      {
        collection: 'calendarEvents',
        key: event.id,
        baseRevision: '0',
        before: null,
        after: event,
      },
    ]);
    const change = {
      cursor: '1',
      operationId: g.operationId,
      records: [
        {
          collection: 'calendarEvents',
          key: event.id,
          revision: '1',
          value: event,
        },
      ],
    };
    f.env.ACCOUNT_MAX_SYNC_HISTORY_BYTES =
      jsonBytes(change) + jsonBytes({ status: 'applied', change }) - 1;
    const rejected = await push(device, account.id, g);
    assert.equal(rejected.statusCode, 413);
    assert.deepEqual(rejected.json(), { code: 'account_history_limit' });
    assert.equal(Number((await counts(f, account.id))?.sequence), 0);
    for (const table of [
      'domain_records',
      'change_groups',
      'operations',
      'account_sync_budgets',
      'notification_event_state',
      'notification_schedules',
    ])
      assert.equal((await rows(f.pool, `SELECT * FROM ${table}`)).length, 0);
    f.env.ACCOUNT_MAX_SYNC_HISTORY_BYTES *= 2;
    const applied = await push(device, account.id, g);
    assert.equal(applied.json<PushResult>().status, 'applied');
    const budget = await rows(f.pool, 'SELECT * FROM account_sync_budgets');
    assert.deepEqual(
      (await push(device, account.id, g)).json(),
      applied.json(),
    );
    assert.deepEqual(
      await rows(f.pool, 'SELECT * FROM account_sync_budgets'),
      budget,
    );
    // Existing accounts lazily initialize history, rather than resetting their allowance.
    await f.pool.execute('DELETE FROM account_sync_budgets');
    f.env.ACCOUNT_MAX_SYNC_HISTORY_BYTES = 1;
    assert.equal(
      (await push(device, account.id, group([mutation(task())]))).statusCode,
      413,
    );
  } finally {
    await f.close();
  }
});

void test('conflict quota preserves both versions, permits resolution and frees a slot without duplicating retried groups', async () => {
  const f = await fixture(undefined, undefined, undefined, {
    ACCOUNT_MAX_CONFLICTS: 1,
  });
  try {
    const { device, account } = await user(f.app);
    const seed = task();
    await push(device, account.id, group([mutation(seed)]));
    const stale = group([
      mutation({ ...seed, title: 'Synthetic offline version' }),
    ]);
    const first = (await push(device, account.id, stale)).json<PushResult>();
    assert.equal(first.status, 'conflict');
    if (first.status !== 'conflict') throw new Error('Expected conflict');
    assert.deepEqual((await push(device, account.id, stale)).json(), first);
    const blocked = group([
      mutation({ ...seed, title: 'Another offline version' }),
    ]);
    assert.deepEqual((await push(device, account.id, blocked)).json(), {
      code: 'account_conflict_limit',
    });
    const resolution = await device.response('sync/resolve', {
      accountId: account.id,
      timeZone: 'Europe/Rome',
      conflictId: first.conflict.id,
      operationId: randomUUID(),
      expected: first.conflict.current,
      choice: 'synced',
    });
    assert.equal(resolution.json<PushResult>().status, 'applied');
    assert.equal(
      (await push(device, account.id, blocked)).json<PushResult>().status,
      'conflict',
    );
  } finally {
    await f.close();
  }
});

void test('large reviewed offline import uses its bounded bulk allowance; ordinary pushes reject the same 5,001-mutation batch', async (context) => {
  const f = await fixture();
  try {
    const { device, account } = await user(f.app);
    const g = group(Array.from({ length: 5001 }, () => mutation(task())));
    const rejected = await push(device, account.id, g);
    assert.equal(rejected.statusCode, 413);
    assert.deepEqual(rejected.json(), { code: 'sync_group_limit' });
    const started = performance.now();
    const accepted = await push(device, account.id, {
      ...g,
      intent: 'guest-copy',
    });
    assert.equal(accepted.statusCode, 200);
    assert.equal(accepted.json<PushResult>().status, 'applied');
    assert.equal(Number((await counts(f, account.id))?.records), 5001);
    context.diagnostic(
      `5,001-record synthetic import: ${((performance.now() - started) / 1000).toFixed(2)} s; request ${jsonBytes(g)} bytes.`,
    );
    const data = emptySnapshot();
    data.tasks = g.mutations.map((m) => taskSchema.parse(m.after));
    const restore = await device.response('sync/replace', {
      accountId: account.id,
      expectedCursor: '1',
      operationId: randomUUID(),
      timeZone: 'Europe/Rome',
      data,
    });
    assert.equal(restore.json<PushResult>().status, 'applied');
    const replay = await push(device, account.id, {
      ...g,
      intent: 'guest-copy',
    });
    assert.deepEqual(replay.json(), accepted.json());
  } finally {
    await f.close();
  }
});

void test('password hashing rejects excess concurrent work and releases capacity on success/failure', async () => {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  const running = Array.from({ length: 4 }, () => passwordWork(() => wait));
  await assert.rejects(
    passwordWork(() => Promise.resolve()),
    (e) => e instanceof HttpError && e.statusCode === 429,
  );
  release();
  await Promise.all(running);
  await assert.rejects(
    passwordWork(() => Promise.reject(new Error('Synthetic hashing failure'))),
  );
  assert.equal(
    await passwordWork(() => Promise.resolve('available')),
    'available',
  );
});

void test('bulk admission limits unfinished request bodies and releases every slot after client abort', async () => {
  const f = await fixture();
  const requests: ClientRequest[] = [];
  try {
    const { account, device } = await user(f.app);
    await f.app.listen({ host: '127.0.0.1', port: 0 });
    const address = f.app.server.address();
    if (!address || typeof address === 'string')
      throw new Error('Missing test listener');
    for (let i = 0; i < 4; i++) {
      const request = httpRequest({
        host: '127.0.0.1',
        port: address.port,
        path: '/api/v1/sync/push',
        method: 'POST',
        headers: {
          origin: f.env.APP_ORIGIN,
          cookie: device.cookie,
          'x-orbit-csrf': device.csrf,
          'content-type': 'application/json',
          'content-length': '1024',
        },
      });
      request.on('error', () => {});
      request.write('{"');
      requests.push(request);
    }
    const deadline = Date.now() + 5000;
    while (true) {
      const [budget] = await rows<RowDataPacket & { requests: number }>(
        f.pool,
        'SELECT requests FROM account_request_budgets WHERE user_id=?',
        [account.id],
      );
      if (budget?.requests === 4) break;
      assert.ok(Date.now() < deadline, 'Requests did not reach admission gate');
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const extra = await push(device, account.id, group([mutation(task())]));
    assert.equal(extra.statusCode, 429);
    requests.forEach((r) => r.destroy());
    const retry = group([mutation(task())]);
    let response;
    do {
      await new Promise((resolve) => setTimeout(resolve, 25));
      response = await push(device, account.id, retry);
      assert.ok(
        Date.now() < deadline,
        'Aborted requests did not release admission slots',
      );
    } while (response.statusCode === 429);
    assert.equal(response.statusCode, 200);
  } finally {
    requests.forEach((r) => r.destroy());
    await f.close();
  }
});

void test('active session storage is bounded per account and expiry frees a slot without revoking other devices', async () => {
  const f = await fixture();
  try {
    const { account, device, email } = await user(f.app);
    for (let n = 1; n < 20; n++) await new Device(f.app).login(email);
    const excess = await new Device(f.app).response('auth/login', {
      email,
      password: 'Synthetic orbit passphrase!',
    });
    assert.equal(excess.statusCode, 429);
    assert.deepEqual(excess.json(), { code: 'session_limit' });
    assert.equal((await device.session()).account?.id, account.id);
    await f.pool.execute(
      'UPDATE sessions SET expires_at=DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE user_id=? AND token_hash<>? LIMIT 1',
      [
        account.id,
        createHash('sha256').update(device.cookie.split('=')[1]!).digest('hex'),
      ],
    );
    await new Device(f.app).login(email);
    const [count] = await rows<RowDataPacket & { count: number }>(
      f.pool,
      'SELECT COUNT(*) AS count FROM sessions WHERE user_id=?',
      [account.id],
    );
    assert.equal(Number(count?.count), 20);
  } finally {
    await f.close();
  }
});

void test('history entry and bulk record limits reject atomically while acknowledged retries remain usable at capacity', async () => {
  const f = await fixture(undefined, undefined, undefined, {
    ACCOUNT_MAX_SYNC_HISTORY_ENTRIES: 2,
    ACCOUNT_MAX_RECORDS: 2,
    SYNC_MAX_MUTATIONS: 1,
  });
  try {
    const { account, device } = await user(f.app);
    const batch = group([mutation(task()), mutation(task())]);
    assert.deepEqual((await push(device, account.id, batch)).json(), {
      code: 'sync_group_limit',
    });
    const g = { ...batch, intent: 'guest-copy' as const };
    const accepted = await push(device, account.id, g);
    assert.equal(accepted.json<PushResult>().status, 'applied');
    const baseline = await counts(f, account.id);
    assert.equal(
      (await push(device, account.id, group([mutation(task())]))).statusCode,
      413,
    );
    const data = emptySnapshot();
    data.tasks = [task(), task(), task()];
    const restore = await device.response('sync/replace', {
      accountId: account.id,
      expectedCursor: '1',
      operationId: randomUUID(),
      timeZone: 'Europe/Rome',
      data,
    });
    assert.deepEqual(restore.json(), { code: 'sync_group_limit' });
    assert.deepEqual(await counts(f, account.id), baseline);
    assert.deepEqual(
      (await push(device, account.id, g)).json(),
      accepted.json(),
    );
  } finally {
    await f.close();
  }
});

void test('additive SQL upgrade preserves existing users, sessions, tokens, records and idempotent history and is restart-safe', async () => {
  const f = await fixture(undefined, undefined, undefined, {}, false);
  try {
    const stop = authService(f.pool, f.env).startAccountMail();
    const { account, device, email } = await user(f.app).finally(stop);
    const g = group([mutation(task())]);
    const accepted = await push(device, account.id, g);
    const tables = [
      'users',
      'sessions',
      'email_tokens',
      'sync_heads',
      'domain_records',
      'operations',
      'change_groups',
    ];
    const before = await Promise.all(
      tables.map((table) => rows(f.pool, `SELECT * FROM ${table}`)),
    );
    // Only this disposable orbit_test_* fixture is reverted to its migration-002 metadata.
    for (const table of [
      'account_request_budgets',
      'account_sync_budgets',
      'verification_requests',
      'recovery_requests',
      'recovery_queue_guard',
    ])
      await f.pool.execute(`DROP TABLE ${table}`);
    await f.pool.execute(
      "DELETE FROM schema_migrations WHERE name IN ('003_account_budgets_and_recovery.sql','004_verification_queue.sql')",
    );
    await migrate(f.pool);
    await migrate(f.pool);
    // A deployed migration-003 database may already have recovery mail waiting.
    await enqueueRecovery(f.pool, email);
    const queuedRecovery = await rows(
      f.pool,
      'SELECT * FROM recovery_requests',
    );
    await f.pool.execute('DROP TABLE verification_requests');
    await f.pool.execute('DELETE FROM recovery_queue_guard WHERE id=2');
    await f.pool.execute(
      "DELETE FROM schema_migrations WHERE name='004_verification_queue.sql'",
    );
    await migrate(f.pool);
    await migrate(f.pool);
    assert.deepEqual(
      await rows(f.pool, 'SELECT * FROM recovery_requests'),
      queuedRecovery,
    );
    assert.deepEqual(
      await rows(f.pool, 'SELECT email FROM verification_requests'),
      [],
    );
    assert.deepEqual(
      await Promise.all(
        tables.map((table) => rows(f.pool, `SELECT * FROM ${table}`)),
      ),
      before,
    );
    assert.equal((await device.session()).account?.id, account.id);
    assert.deepEqual(
      (await push(device, account.id, g)).json(),
      accepted.json(),
    );
    assert.equal(
      (
        await push(device, account.id, group([mutation(task())]))
      ).json<PushResult>().status,
      'applied',
    );
  } finally {
    await f.close();
  }
});
