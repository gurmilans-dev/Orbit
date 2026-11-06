import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import webpush from 'web-push';
import type { RowDataPacket } from 'mysql2/promise';
import { fixture, user, Device } from './helpers';
import { rows, transaction } from '../database';
import {
  publicAddress,
  validPushEndpoint,
  type PushSender,
} from '../push-transport';
import { processReminder } from '../notification-worker';
import { reconcileReminders } from '../notification-schedules';
import { reminderMinutes } from '../../shared/reminders';
import { calendarEventSchema, type CalendarEvent } from '../../shared/domain';
import {
  bootstrapSchema,
  emptySnapshot,
  pushResultSchema,
  type PushResult,
} from '../../shared/contracts';
import type {
  PushPayload,
  PushSubscriptionInput,
} from '../../shared/notifications';
let f: Awaited<ReturnType<typeof fixture>>;
const calls: PushPayload[] = [];
const keys = webpush.generateVAPIDKeys();
before(async () => {
  f = await fixture('http://127.0.0.1:5173', {
    ...keys,
    sender: (_subscription, payload) => {
      calls.push(payload);
      return Promise.resolve(201);
    },
  });
});
after(async () => {
  await f?.close();
});
afterEach(async () => {
  await f.pool.execute(
    "UPDATE notification_deliveries SET status='cancelled',lease_token=NULL WHERE status IN ('pending','sending')",
  );
});
function subscription(accountId: string): PushSubscriptionInput {
  return {
    accountId,
    installationId: randomUUID(),
    language: 'it',
    subscription: {
      endpoint: `https://push.example.test/${randomUUID()}`,
      keys: {
        p256dh: keys.publicKey,
        auth: randomBytes(16).toString('base64url'),
      },
    },
  };
}
void test('push device budget is per account, permits renewal and frees capacity after revocation', async () => {
  const { account, device } = await user(f.app);
  const subscriptions = Array.from({ length: 10 }, () =>
    subscription(account.id),
  );
  for (const sub of subscriptions)
    await device.request('notifications/subscribe', sub);
  const extra = subscription(account.id);
  const rejected = await device.response('notifications/subscribe', extra);
  assert.equal(rejected.statusCode, 409);
  assert.deepEqual(rejected.json(), { code: 'push_device_limit' });
  await device.request('notifications/subscribe', subscriptions[0]);
  await device.request('notifications/unsubscribe', {
    accountId: account.id,
    installationId: subscriptions[0]!.installationId,
  });
  await device.request('notifications/subscribe', extra);
  const [count] = await rows<RowDataPacket & { count: number }>(
    f.pool,
    'SELECT COUNT(*) AS count FROM notification_subscriptions WHERE user_id=?',
    [account.id],
  );
  assert.equal(Number(count?.count), 10);
});
function appointment(): CalendarEvent {
  const starts = Date.now() + 3660_000;
  const time = new Date().toISOString();
  return calendarEventSchema.parse({
    id: randomUUID(),
    title: 'Synthetic private title',
    startsAt: new Date(starts).toISOString(),
    endsAt: new Date(starts + 3600_000).toISOString(),
    timeZone: 'Europe/Rome',
    createdAt: time,
    updatedAt: time,
    meetingUrl: 'https://example.test/private',
    contacts: [{ id: randomUUID(), email: 'private@example.test' }],
    reminders: [{ id: randomUUID(), minutesBefore: 60 }],
  });
}
async function push(
  device: Device,
  accountId: string,
  beforeValue: CalendarEvent | null,
  afterValue: CalendarEvent | null,
  baseRevision = '0',
  operationId = randomUUID(),
): Promise<PushResult> {
  return pushResultSchema.parse(
    await device.request('sync/push', {
      accountId,
      timeZone: 'Europe/Rome',
      group: {
        operationId,
        mutations: [
          {
            collection: 'calendarEvents',
            key: (afterValue ?? beforeValue)!.id,
            baseRevision,
            before: beforeValue,
            after: afterValue,
          },
        ],
      },
    }),
  );
}
async function scheduled(accountId: string) {
  return rows<
    RowDataPacket & {
      id: string;
      due_at: string;
      generation: string;
      active: number;
    }
  >(
    f.pool,
    'SELECT * FROM notification_schedules WHERE user_id=? ORDER BY due_at',
    [accountId],
  );
}
async function deliveries(accountId: string) {
  return rows<
    RowDataPacket & {
      id: string;
      status: string;
      attempts: number;
      lease_token: string | null;
    }
  >(f.pool, 'SELECT * FROM notification_deliveries WHERE user_id=?', [
    accountId,
  ]);
}
async function setup() {
  const owner = await user(f.app);
  const sub = subscription(owner.account.id);
  await owner.device.request('notifications/subscribe', sub);
  const event = appointment();
  const result = await push(owner.device, owner.account.id, null, event);
  assert.equal(result.status, 'applied');
  const schedule = (await scheduled(owner.account.id))[0]!;
  return {
    ...owner,
    sub,
    event,
    result,
    schedule,
    due: Number(schedule.due_at),
  };
}
void test('subscription endpoints enforce verification, CSRF, session ownership and private-address protection', async () => {
  const a = await user(f.app),
    b = await user(f.app),
    unverified = await user(f.app, false);
  const input = subscription(a.account.id);
  assert.equal(
    (
      await a.device.response('notifications/subscribe', input, {
        'x-orbit-csrf': 'wrong',
      })
    ).statusCode,
    403,
  );
  assert.equal(
    (
      await unverified.device.response('notifications/subscribe', {
        ...input,
        accountId: unverified.account.id,
      })
    ).statusCode,
    403,
  );
  await a.device.request('notifications/subscribe', input);
  for (const path of ['notifications/unsubscribe', 'notifications/test'])
    assert.equal(
      (
        await unverified.device.response(path, {
          accountId: unverified.account.id,
          installationId: randomUUID(),
        })
      ).statusCode,
      403,
    );
  assert.equal(
    (
      await b.device.response('notifications/subscribe', {
        ...input,
        accountId: b.account.id,
      })
    ).statusCode,
    403,
  );
  assert.equal(
    (
      await b.device.response('notifications/unsubscribe', {
        accountId: a.account.id,
        installationId: input.installationId,
      })
    ).statusCode,
    403,
  );
  for (const endpoint of [
    'http://example.test',
    'https://127.0.0.1',
    'https://[::1]',
    'https://[::ffff:127.0.0.1]',
    'https://10.0.0.1',
    'https://localhost',
    'https://user:pass@example.test',
    'https://example.test:3308',
  ])
    assert.equal(validPushEndpoint(endpoint), false, endpoint);
  for (const address of [
    '192.168.0.1',
    '169.254.169.254',
    '0.0.0.0',
    '::1',
    '::ffff:10.0.0.1',
    'fc00::1',
  ])
    assert.equal(publicAddress(address), false, address);
  assert.equal(publicAddress('8.8.8.8'), true);
  const before = calls.length;
  await a.device.request('notifications/test', {
    accountId: a.account.id,
    installationId: input.installationId,
  });
  assert.equal(calls.length, before + 1);
  assert.equal(calls.at(-1)?.eventId, null);
  await a.device.request('auth/logout', {});
  assert.equal(
    (
      await rows(
        f.pool,
        'SELECT * FROM notification_subscriptions WHERE user_id=?',
        [a.account.id],
      )
    ).length,
    0,
  );
});
void test('domain commits create schedules atomically, retries are idempotent and content edits preserve generation', async () => {
  const { device, account, event, result, schedule } = await setup();
  assert.equal(result.status, 'applied');
  if (result.status !== 'applied') return;
  await device.request('notifications/subscribe', subscription(account.id));
  assert.equal(
    (await deliveries(account.id)).filter((d) => d.status === 'pending').length,
    2,
  );
  const renamed = {
    ...event,
    title: 'Renamed privately',
    links: [
      {
        id: randomUUID(),
        label: 'Private notes',
        url: 'https://example.test/notes',
      },
    ],
  };
  const operationId = randomUUID();
  const changed = await push(
    device,
    account.id,
    event,
    renamed,
    result.change.cursor,
    operationId,
  );
  assert.equal(changed.status, 'applied');
  assert.deepEqual(
    await push(
      device,
      account.id,
      event,
      renamed,
      result.change.cursor,
      operationId,
    ),
    changed,
  );
  assert.equal((await scheduled(account.id)).length, 1);
  assert.equal(
    (await scheduled(account.id))[0]?.generation,
    schedule.generation,
  );
  await assert.rejects(
    transaction(f.pool, async (connection) => {
      await reconcileReminders(connection, account.id, event.id, {
        ...renamed,
        startsAt: new Date(Date.parse(event.startsAt) + 3600_000).toISOString(),
        endsAt: new Date(Date.parse(event.endsAt) + 3600_000).toISOString(),
      });
      throw new Error('Synthetic rollback');
    }),
  );
  assert.equal((await scheduled(account.id)).length, 1);
  assert.equal(
    (await deliveries(account.id)).filter((d) => d.status === 'pending').length,
    2,
  );
});
void test('concurrent workers claim a delivery once and push only generic identifiers; later edits/deletion cancel schedules', async () => {
  const { device, account, event, result, due } = await setup();
  if (result.status !== 'applied') return;
  const sent: PushPayload[] = [];
  const sender: PushSender = (_s, p) => {
    sent.push(p);
    return Promise.resolve(201);
  };
  await Promise.all([
    processReminder(f.pool, sender, () => due + 1000),
    processReminder(f.pool, sender, () => due + 1000),
  ]);
  assert.equal(sent.length, 1);
  assert.equal(JSON.stringify(sent).includes('private'), false);
  assert.equal((await deliveries(account.id))[0]?.status, 'sent');
  const moved = {
    ...event,
    startsAt: new Date(Date.parse(event.startsAt) + 7200_000).toISOString(),
    endsAt: new Date(Date.parse(event.endsAt) + 7200_000).toISOString(),
  };
  const changed = await push(
    device,
    account.id,
    event,
    moved,
    result.change.cursor,
  );
  assert.equal(changed.status, 'applied');
  if (changed.status !== 'applied') return;
  assert.equal((await scheduled(account.id)).filter((s) => s.active).length, 1);
  await push(device, account.id, moved, null, changed.change.cursor);
  assert.equal((await scheduled(account.id)).filter((s) => s.active).length, 0);
  assert.equal(
    (await deliveries(account.id)).filter((d) => d.status === 'pending').length,
    0,
  );
});
void test('interrupted leases recover with the same delivery id; retries expire without a burst of old messages', async () => {
  const { account, due } = await setup();
  const first = (await deliveries(account.id))[0]!;
  await f.pool.execute(
    "UPDATE notification_deliveries SET status='sending',lease_until=?,lease_token=? WHERE id=?",
    [due - 1, randomUUID(), first.id],
  );
  const sent: string[] = [];
  const retry: PushSender = (_s, p) => {
    sent.push(p.deliveryId);
    return Promise.resolve(503);
  };
  await processReminder(f.pool, retry, () => due + 1000);
  assert.equal((await deliveries(account.id))[0]?.status, 'pending');
  await processReminder(
    f.pool,
    (_s, p) => {
      sent.push(p.deliveryId);
      return Promise.resolve(201);
    },
    () => due + 30_000,
  );
  assert.deepEqual(sent, [first.id, first.id]);
  assert.equal((await deliveries(account.id))[0]?.status, 'sent');
  const another = await setup();
  let calls = 0;
  await processReminder(
    f.pool,
    () => {
      calls++;
      return Promise.resolve(201);
    },
    () => another.due + 300_001,
  );
  assert.equal(calls, 0);
  assert.equal((await deliveries(another.account.id))[0]?.status, 'expired');
});
void test('three distinct offsets have independent stable deliveries and are each sent once', async () => {
  const owner = await user(f.app);
  await owner.device.request(
    'notifications/subscribe',
    subscription(owner.account.id),
  );
  const original = appointment();
  const start = Date.now() + 8 * 86400_000;
  const event = {
    ...original,
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + 3600_000).toISOString(),
    reminders: [10080, 60, 0].map((minutesBefore) => ({
      id: randomUUID(),
      minutesBefore,
    })),
  };
  await push(owner.device, owner.account.id, null, event);
  const schedules = await scheduled(owner.account.id);
  assert.deepEqual(
    schedules.map((s) => Number(s.due_at)),
    [start - 10080 * 60000, start - 60 * 60000, start],
  );
  const accepted: string[] = [];
  const sender: PushSender = (_subscription, payload) => {
    accepted.push(payload.deliveryId);
    return Promise.resolve(201);
  };
  for (const schedule of schedules) {
    await processReminder(f.pool, sender, () => Number(schedule.due_at) + 1000);
    await processReminder(f.pool, sender, () => Number(schedule.due_at) + 2000);
  }
  assert.equal(new Set(accepted).size, 3);
  assert.equal(accepted.length, 3);
  assert.equal(
    (await deliveries(owner.account.id)).filter((d) => d.status === 'sent')
      .length,
    3,
  );
});
void test('minute, hour and day inputs schedule and deliver exactly across DST, and edits reschedule atomically', async () => {
  const owner = await user(f.app);
  await owner.device.request(
    'notifications/subscribe',
    subscription(owner.account.id),
  );
  const event = {
    ...appointment(),
    startsAt: '2027-03-28T01:30:00.000Z',
    endsAt: '2027-03-28T02:30:00.000Z',
    reminders: [
      reminderMinutes('15', 'minutes'),
      reminderMinutes('2', 'hours'),
      reminderMinutes('1', 'days'),
    ].map((minutesBefore) => ({ id: randomUUID(), minutesBefore })),
  };
  const result = await push(owner.device, owner.account.id, null, event);
  assert.equal(result.status, 'applied');
  if (result.status !== 'applied') return;
  const schedules = await scheduled(owner.account.id);
  assert.deepEqual(
    schedules.map((entry) => Number(entry.due_at)),
    [
      '2027-03-27T01:30:00.000Z',
      '2027-03-27T23:30:00.000Z',
      '2027-03-28T01:15:00.000Z',
    ].map(Date.parse),
  );
  const accepted: string[] = [];
  for (const schedule of schedules)
    await processReminder(
      f.pool,
      (_subscription, payload) => {
        accepted.push(payload.deliveryId);
        return Promise.resolve(201);
      },
      () => Number(schedule.due_at) + 1000,
    );
  assert.equal(new Set(accepted).size, 3);
  const edited = {
    ...event,
    reminders: event.reminders.map((entry, index) =>
      index === 1
        ? { ...entry, minutesBefore: reminderMinutes('3', 'hours') }
        : entry,
    ),
  };
  const updated = await push(
    owner.device,
    owner.account.id,
    event,
    edited,
    result.change.cursor,
  );
  assert.equal(updated.status, 'applied');
  if (updated.status !== 'applied') return;
  const active = (await scheduled(owner.account.id)).filter(
    (entry) => entry.active,
  );
  assert.equal(active.length, 3);
  assert.ok(
    active.some(
      (entry) =>
        Number(entry.due_at) === Date.parse('2027-03-27T22:30:00.000Z'),
    ),
  );
  const invalid = {
    ...edited,
    reminders: edited.reminders.map((entry) => ({
      ...entry,
      minutesBefore: 60,
    })),
  };
  const rejected = await owner.device.response('sync/push', {
    accountId: owner.account.id,
    timeZone: 'Europe/Rome',
    group: {
      operationId: randomUUID(),
      mutations: [
        {
          collection: 'calendarEvents',
          key: event.id,
          baseRevision: updated.change.cursor,
          before: edited,
          after: invalid,
        },
      ],
    },
  });
  assert.equal(rejected.statusCode, 200);
  const rejectedResult = pushResultSchema.parse(rejected.json());
  assert.equal(rejectedResult.status, 'conflict');
  if (rejectedResult.status === 'conflict')
    assert.equal(rejectedResult.conflict.reason, 'relationships_changed');
  assert.deepEqual(
    (await scheduled(owner.account.id)).filter((entry) => entry.active),
    active,
  );
});

void test('the worker rechecks the actual appointment before sending even if a stale schedule remains active', async () => {
  const { account, event, due } = await setup();
  // Defense in depth: simulate an inconsistent stale scheduler after a record tombstone.
  await f.pool.execute(
    "UPDATE domain_records SET payload=NULL WHERE user_id=? AND collection='calendarEvents' AND record_key=?",
    [account.id, event.id],
  );
  let sent = 0;
  await processReminder(
    f.pool,
    () => {
      sent++;
      return Promise.resolve(201);
    },
    () => due + 1000,
  );
  assert.equal(sent, 0);
  assert.equal((await deliveries(account.id))[0]?.status, 'cancelled');
});
void test('gone subscriptions are removed and newer subscription replacements are not revoked by stale responses', async () => {
  const { account, device, sub, due } = await setup();
  await processReminder(
    f.pool,
    async () => {
      await device.request('notifications/subscribe', {
        ...sub,
        subscription: {
          ...sub.subscription,
          endpoint: 'https://push.example.test/replaced',
        },
      });
      return 410;
    },
    () => due + 1000,
  );
  assert.equal(
    (
      await rows(
        f.pool,
        'SELECT * FROM notification_subscriptions WHERE user_id=?',
        [account.id],
      )
    ).length,
    1,
  );
  await device.request('notifications/unsubscribe', {
    accountId: account.id,
    installationId: sub.installationId,
  });
  const other = await setup();
  await processReminder(
    f.pool,
    () => Promise.resolve(410),
    () => other.due + 1000,
  );
  assert.equal(
    (
      await rows(
        f.pool,
        'SELECT * FROM notification_subscriptions WHERE user_id=?',
        [other.account.id],
      )
    ).length,
    0,
  );
});
void test('conflict decisions and guarded account replacement reconcile schedules against the committed version', async () => {
  const { account, device, email, event, result } = await setup();
  if (result.status !== 'applied') return;
  const other = new Device(f.app);
  await other.login(email);
  const moved = {
    ...event,
    startsAt: new Date(Date.parse(event.startsAt) + 3600_000).toISOString(),
    endsAt: new Date(Date.parse(event.endsAt) + 3600_000).toISOString(),
  };
  const first = await push(
    device,
    account.id,
    event,
    moved,
    result.change.cursor,
  );
  assert.equal(first.status, 'applied');
  const local = {
    ...event,
    reminders: [{ ...event.reminders![0]!, minutesBefore: 30 }],
  };
  const conflict = await push(
    other,
    account.id,
    event,
    local,
    result.change.cursor,
  );
  assert.equal(conflict.status, 'conflict');
  if (conflict.status !== 'conflict') return;
  const expected = bootstrapSchema.parse(
    await device.request('sync/bootstrap?accountId=' + account.id),
  ).records;
  await device.request('sync/resolve', {
    accountId: account.id,
    timeZone: 'Europe/Rome',
    conflictId: conflict.conflict.id,
    operationId: randomUUID(),
    choice: 'device',
    expected: expected.filter(
      (r) => r.collection === 'calendarEvents' && r.key === event.id,
    ),
  });
  const snapshot = bootstrapSchema.parse(
    await device.request('sync/bootstrap?accountId=' + account.id),
  );
  const current = snapshot.records.find((r) => r.key === event.id)?.value;
  assert.equal(current?.startsAt, moved.startsAt);
  assert.equal((await scheduled(account.id)).filter((s) => s.active).length, 1);
  await device.request('sync/replace', {
    accountId: account.id,
    expectedCursor: snapshot.cursor,
    operationId: randomUUID(),
    timeZone: 'Europe/Rome',
    data: emptySnapshot(),
  });
  assert.equal((await scheduled(account.id)).filter((s) => s.active).length, 0);
});
