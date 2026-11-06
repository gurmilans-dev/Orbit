import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { fixture, user, Device, emailToken } from './helpers';
import {
  bootstrapSchema,
  pushResultSchema,
  changesSchema,
  conflictListSchema,
  emptySnapshot,
  type Mutation,
  type PushGroup,
} from '../../shared/contracts';
import { taskSchema } from '../../shared/domain';
import { rows } from '../database';

let f: Awaited<ReturnType<typeof fixture>>;
before(async () => {
  f = await fixture();
});
after(async () => {
  await f?.close();
});
const now = () => new Date().toISOString();
function task(title = 'Synthetic task') {
  const timestamp = now();
  return taskSchema.parse({
    id: randomUUID(),
    title,
    priority: 'none',
    status: 'open',
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}
function group(mutations: Mutation[]): PushGroup {
  return { operationId: randomUUID(), mutations };
}
const push = async (device: Device, accountId: string, value: PushGroup) =>
  pushResultSchema.parse(
    await device.request('sync/push', {
      accountId,
      timeZone: 'Europe/Rome',
      group: value,
    }),
  );
void test('registration, real verification email, one-use token, opaque cookie, CSRF, account isolation and logout', async () => {
  const { device, account, email } = await user(f.app, false);
  const blocked = await device.response(
    `sync/bootstrap?accountId=${account.id}`,
  );
  assert.equal(blocked.statusCode, 403);
  const token = await emailToken(email, 'verify');
  await device.request('auth/verify', { token });
  assert.equal(
    (await device.response('auth/verify', { token })).statusCode,
    400,
  );
  assert.equal((await device.session()).account?.verified, true);
  const value = task();
  const g = group([
    {
      collection: 'tasks',
      key: value.id,
      baseRevision: '0',
      before: null,
      after: value,
    },
  ]);
  assert.equal(
    (
      await device.response(
        'sync/push',
        { accountId: account.id, timeZone: 'Europe/Rome', group: g },
        { 'x-orbit-csrf': 'bad' },
      )
    ).statusCode,
    403,
  );
  assert.equal(
    (
      await device.response(
        'auth/logout',
        {},
        { origin: 'https://attacker.example' },
      )
    ).statusCode,
    403,
  );
  const other = await user(f.app);
  assert.equal(
    (await other.device.response(`sync/bootstrap?accountId=${account.id}`))
      .statusCode,
    403,
  );
  assert.equal(
    (
      await other.device.response('sync/push', {
        accountId: account.id,
        timeZone: 'Europe/Rome',
        group: g,
      })
    ).statusCode,
    403,
  );
  assert.equal(
    (await device.response(`sync/bootstrap?accountId=${account.id}`))
      .statusCode,
    200,
  );
  const login = await device.response('auth/login', {
    email,
    password: 'Synthetic orbit passphrase!',
  });
  assert.match(String(login.headers['set-cookie']), /HttpOnly/);
  assert.match(String(login.headers['set-cookie']), /SameSite=Lax/i);
  await device.session();
  const cookie = device.cookie;
  await device.request('auth/logout', {});
  device.cookie = cookie;
  assert.equal(
    (await device.response(`sync/bootstrap?accountId=${account.id}`))
      .statusCode,
    401,
  );
});
void test('recovery tokens are hashed, expire, are single-use, and revoke every device session', async () => {
  const { device, account, email } = await user(f.app);
  const second = new Device(f.app);
  await second.login(email);
  await device.request('auth/forgot', { email });
  const token = await emailToken(email, 'reset');
  const stored = await rows<RowDataPacket & { token_hash: string }>(
    f.pool,
    'SELECT token_hash FROM email_tokens WHERE user_id=?',
    [account.id],
  );
  assert.notEqual(stored[0]?.token_hash, token);
  assert.equal(stored[0]?.token_hash.length, 64);
  await device.request('auth/reset', {
    token,
    password: 'A different synthetic password!',
  });
  assert.equal((await second.session()).account, null);
  assert.equal(
    (
      await device.response('auth/reset', {
        token,
        password: 'A different synthetic password!',
      })
    ).statusCode,
    400,
  );
  assert.equal(
    (
      await device.response('auth/login', {
        email,
        password: 'Synthetic orbit passphrase!',
      })
    ).statusCode,
    401,
  );
  await device.login(email, 'A different synthetic password!');
  await f.pool.execute(
    'UPDATE recovery_requests SET requested_at=requested_at-61000 WHERE email IS NULL',
  );
  await device.request('auth/forgot', { email });
  const expired = await emailToken(email, 'reset', token);
  await f.pool.execute(
    'UPDATE email_tokens SET expires_at=DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE user_id=?',
    [account.id],
  );
  assert.equal(
    (
      await device.response('auth/reset', {
        token: expired,
        password: 'Another synthetic password!',
      })
    ).statusCode,
    400,
  );
  await f.pool.execute(
    'UPDATE sessions SET expires_at=DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE user_id=?',
    [account.id],
  );
  assert.equal(
    (await device.response(`sync/bootstrap?accountId=${account.id}`))
      .statusCode,
    401,
  );
});
void test('operation retries, transaction feed boundaries, revisions, durable conflicts and changed-field resolution', async () => {
  const { device, account, email } = await user(f.app);
  const second = new Device(f.app);
  await second.login(email);
  const value = task();
  const initial = group([
    {
      collection: 'tasks',
      key: value.id,
      baseRevision: '0',
      before: null,
      after: value,
    },
  ]);
  const created = await push(device, account.id, initial);
  assert.equal(created.status, 'applied');
  assert.deepEqual(await push(device, account.id, initial), created);
  if (created.status !== 'applied') throw new Error('Expected commit');
  const revision = created.change.cursor;
  const a = { ...value, title: 'Edited on PC' };
  const b = { ...value, description: 'Edited on phone' };
  const resultA = await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: revision,
        before: value,
        after: a,
      },
    ]),
  );
  assert.equal(resultA.status, 'applied');
  const resultB = await push(
    second,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: revision,
        before: value,
        after: b,
      },
    ]),
  );
  assert.equal(resultB.status, 'conflict');
  if (resultB.status !== 'conflict') throw new Error('Expected conflict');
  assert.deepEqual(resultB.conflict.group.mutations[0]?.after, b);
  if (resultA.status !== 'applied') throw new Error('Expected PC commit');
  const third = { ...a, priority: 'high' as const };
  await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: resultA.change.cursor,
        before: a,
        after: third,
      },
    ]),
  );
  const preview = conflictListSchema.parse(
    await second.request(`sync/conflicts?accountId=${account.id}`),
  ).conflicts[0]!;
  assert.equal(preview.current[0]?.value?.priority, 'high');
  const stale = pushResultSchema.parse(
    await second.request('sync/resolve', {
      accountId: account.id,
      conflictId: resultB.conflict.id,
      operationId: randomUUID(),
      timeZone: 'Europe/Rome',
      choice: 'device',
      expected: resultB.conflict.current,
    }),
  );
  assert.equal(stale.status, 'conflict');
  const resolved = pushResultSchema.parse(
    await second.request('sync/resolve', {
      accountId: account.id,
      conflictId: resultB.conflict.id,
      operationId: randomUUID(),
      timeZone: 'Europe/Rome',
      choice: 'device',
      expected: preview.current,
    }),
  );
  assert.equal(resolved.status, 'applied');
  if (resolved.status !== 'applied') throw new Error('Expected commit');
  assert.equal(resolved.change.records[0]?.value?.title, a.title);
  assert.equal(resolved.change.records[0]?.value?.description, b.description);
  assert.equal(resolved.change.records[0]?.value?.priority, 'high');
  const feed = changesSchema.parse(
    await device.request(`sync/changes?accountId=${account.id}&cursor=0`),
  );
  assert.equal(feed.groups.length, 4);
  assert.deepEqual(
    feed.groups.map((g) => g.cursor),
    ['1', '2', '3', '4'],
  );
  const reused = await device.response('sync/push', {
    accountId: account.id,
    timeZone: 'Europe/Rome',
    group: { ...initial, mutations: [{ ...initial.mutations[0], after: a }] },
  });
  assert.equal(reused.statusCode, 409);
});
void test('deleted records retain tombstones; old offline creates and relationship races become conflicts', async () => {
  const { device, account } = await user(f.app);
  const value = task();
  const created = await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: '0',
        before: null,
        after: value,
      },
    ]),
  );
  if (created.status !== 'applied') throw new Error('Expected commit');
  const removed = await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: created.change.cursor,
        before: value,
        after: null,
      },
    ]),
  );
  assert.equal(removed.status, 'applied');
  const stale = await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: '0',
        before: null,
        after: value,
      },
    ]),
  );
  assert.equal(stale.status, 'conflict');
  const bootstrap = bootstrapSchema.parse(
    await device.request(`sync/bootstrap?accountId=${account.id}`),
  );
  assert.equal(bootstrap.records[0]?.value, null);
  assert.equal(bootstrap.records[0]?.revision, '2');
  const invalid = task();
  invalid.projectId = randomUUID();
  const bad = await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: invalid.id,
        baseRevision: '0',
        before: null,
        after: invalid,
      },
    ]),
  );
  assert.equal(bad.status, 'conflict');
  assert.equal(
    bootstrapSchema.parse(
      await device.request(`sync/bootstrap?accountId=${account.id}`),
    ).records.length,
    1,
  );
});
void test('concurrent priority groups, unique habit dates and weekly reviews are revalidated under the account lock', async () => {
  const { device, account, email } = await user(f.app);
  const second = new Device(f.app);
  await second.login(email);
  const values = Array.from({ length: 4 }, () => ({
    ...task(),
    scheduledDate: '2026-10-19',
  }));
  const seed = await push(
    device,
    account.id,
    group(
      values.map((v) => ({
        collection: 'tasks',
        key: v.id,
        baseRevision: '0',
        before: null,
        after: v,
      })),
    ),
  );
  assert.equal(seed.status, 'applied');
  const plans = await Promise.all(
    [device, second].map((d, i) =>
      push(
        d,
        account.id,
        group([
          {
            collection: 'dailyPlans',
            key: '2026-10-19',
            baseRevision: '0',
            before: null,
            after: {
              date: '2026-10-19',
              taskIds: values.slice(i, i + 3).map((v) => v.id),
              updatedAt: now(),
            },
          },
        ]),
      ),
    ),
  );
  assert.equal(plans.filter((p) => p.status === 'applied').length, 1);
  assert.equal(plans.filter((p) => p.status === 'conflict').length, 1);
  const invalid = await device.response('sync/push', {
    accountId: account.id,
    timeZone: 'Europe/Rome',
    group: group([
      {
        collection: 'dailyPlans',
        key: '2026-10-20',
        baseRevision: '0',
        before: null,
        after: {
          date: '2026-10-20',
          taskIds: values.map((v) => v.id),
          updatedAt: now(),
        },
      },
    ]),
  });
  assert.equal(invalid.statusCode, 200);
  assert.equal(pushResultSchema.parse(invalid.json()).status, 'conflict');
  const habitId = randomUUID();
  const timestamp = now();
  await push(
    device,
    account.id,
    group([
      {
        collection: 'habits',
        key: habitId,
        baseRevision: '0',
        before: null,
        after: {
          id: habitId,
          title: 'Synthetic ritual',
          status: 'active',
          schedule: { kind: 'daily' },
          createdAt: timestamp,
          updatedAt: timestamp,
        },
      },
    ]),
  );
  const completions = await Promise.all(
    [device, second].map((d) => {
      const id = randomUUID();
      return push(
        d,
        account.id,
        group([
          {
            collection: 'habitCompletions',
            key: id,
            baseRevision: '0',
            before: null,
            after: { id, habitId, date: '2026-10-19', completedAt: timestamp },
          },
        ]),
      );
    }),
  );
  assert.equal(completions.filter((p) => p.status === 'applied').length, 1);
  const reviews = await Promise.all(
    [device, second].map((d) => {
      const id = randomUUID();
      return push(
        d,
        account.id,
        group([
          {
            collection: 'weeklyReviews',
            key: id,
            baseRevision: '0',
            before: null,
            after: {
              id,
              weekStartDate: '2026-10-19',
              wins: 'Synthetic reflection',
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          },
        ]),
      );
    }),
  );
  assert.equal(reviews.filter((p) => p.status === 'applied').length, 1);
});
void test('account replacement is atomic, conditional, idempotent and emits deletion markers', async () => {
  const { device, account } = await user(f.app);
  const value = task();
  await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: '0',
        before: null,
        after: value,
      },
    ]),
  );
  const replacement = {
    accountId: account.id,
    expectedCursor: '0',
    operationId: randomUUID(),
    data: emptySnapshot(),
    timeZone: 'Europe/Rome',
  };
  assert.equal(
    (await device.response('sync/replace', replacement)).statusCode,
    409,
  );
  assert.equal(
    bootstrapSchema.parse(
      await device.request(`sync/bootstrap?accountId=${account.id}`),
    ).records[0]?.value?.title,
    value.title,
  );
  replacement.expectedCursor = '1';
  const future = emptySnapshot();
  const habitId = randomUUID();
  const timestamp = now();
  future.habits.push({
    id: habitId,
    title: 'Synthetic future validation',
    status: 'active',
    schedule: { kind: 'daily' },
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  future.habitCompletions.push({
    id: randomUUID(),
    habitId,
    date: '9999-12-31',
    completedAt: timestamp,
  });
  assert.equal(
    (await device.response('sync/replace', { ...replacement, data: future }))
      .statusCode,
    400,
  );
  assert.equal(
    bootstrapSchema.parse(
      await device.request(`sync/bootstrap?accountId=${account.id}`),
    ).cursor,
    '1',
  );
  const applied = await device.request('sync/replace', replacement);
  assert.deepEqual(await device.request('sync/replace', replacement), applied);
  const bootstrap = bootstrapSchema.parse(
    await device.request(`sync/bootstrap?accountId=${account.id}`),
  );
  assert.equal(bootstrap.cursor, '2');
  assert.equal(bootstrap.records[0]?.value, null);
});
void test('natural-key conflicts compare both UUIDs and support either resolution without duplicates', async () => {
  const { device, account } = await user(f.app);
  const timestamp = now();
  const original = {
    id: randomUUID(),
    weekStartDate: '2026-10-19',
    wins: 'Synced reflection',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await push(
    device,
    account.id,
    group([
      {
        collection: 'weeklyReviews',
        key: original.id,
        baseRevision: '0',
        before: null,
        after: original,
      },
    ]),
  );
  const local = { ...original, id: randomUUID(), wins: 'Guest reflection' };
  const result = await push(
    device,
    account.id,
    group([
      {
        collection: 'weeklyReviews',
        key: local.id,
        baseRevision: '0',
        before: null,
        after: local,
      },
    ]),
  );
  if (result.status !== 'conflict') throw new Error('Expected collision');
  assert.equal(
    result.conflict.current.find((r) => r.key === original.id)?.value?.wins,
    original.wins,
  );
  const applied = pushResultSchema.parse(
    await device.request('sync/resolve', {
      accountId: account.id,
      conflictId: result.conflict.id,
      operationId: randomUUID(),
      timeZone: 'Europe/Rome',
      expected: result.conflict.current,
      choice: 'device',
    }),
  );
  assert.equal(applied.status, 'applied');
  const records = bootstrapSchema.parse(
    await device.request(`sync/bootstrap?accountId=${account.id}`),
  ).records;
  assert.equal(records.find((r) => r.key === original.id)?.value, null);
  assert.equal(
    records.find((r) => r.key === local.id)?.value?.wins,
    local.wins,
  );
  assert.equal(records.filter((r) => r.value).length, 1);
});
void test('a failed SQL transaction rolls back every domain row, feed sequence and operation acknowledgement', async () => {
  const { device, account } = await user(f.app);
  const value = task();
  const captureId = randomUUID();
  const timestamp = now();
  const input = group([
    {
      collection: 'tasks',
      key: value.id,
      baseRevision: '0',
      before: null,
      after: value,
    },
    {
      collection: 'inboxItems',
      key: captureId,
      baseRevision: '0',
      before: null,
      after: {
        id: captureId,
        content: 'Synthetic rollback',
        status: 'unprocessed',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    },
  ]);
  await f.pool.query(
    "CREATE TRIGGER synthetic_failure BEFORE INSERT ON change_groups FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Synthetic failure'",
  );
  try {
    assert.equal(
      (
        await device.response('sync/push', {
          accountId: account.id,
          timeZone: 'Europe/Rome',
          group: input,
        })
      ).statusCode,
      500,
    );
  } finally {
    await f.pool.query('DROP TRIGGER synthetic_failure');
  }
  const baseline = bootstrapSchema.parse(
    await device.request(`sync/bootstrap?accountId=${account.id}`),
  );
  assert.equal(baseline.records.length, 0);
  assert.equal(baseline.cursor, '0');
  assert.equal((await push(device, account.id, input)).status, 'applied');
});
void test('authentication is rate limited and sequence numbers preserve precision beyond JavaScript integers', async () => {
  const limiter = new Device(f.app);
  for (let i = 0; i < 10; i++)
    assert.equal(
      (
        await limiter.response('auth/login', {
          email: 'missing@example.test',
          password: 'Synthetic invalid passphrase',
        })
      ).statusCode,
      401,
    );
  assert.equal(
    (
      await limiter.response('auth/login', {
        email: 'missing@example.test',
        password: 'Synthetic invalid passphrase',
      })
    ).statusCode,
    429,
  );
  const { device, account } = await user(f.app);
  await f.pool.execute('UPDATE sync_heads SET sequence=? WHERE user_id=?', [
    '9007199254740993',
    account.id,
  ]);
  const value = task();
  const result = await push(
    device,
    account.id,
    group([
      {
        collection: 'tasks',
        key: value.id,
        baseRevision: '0',
        before: null,
        after: value,
      },
    ]),
  );
  if (result.status !== 'applied') throw new Error('Expected commit');
  assert.equal(result.change.cursor, '9007199254740994');
  assert.equal(result.change.records[0]?.revision, result.change.cursor);
});
