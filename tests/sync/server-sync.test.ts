import 'fake-indexeddb/auto';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fixture, user, Device } from '../../server/tests/helpers';
import { OrbitDatabase } from '../../src/db/db';
import {
  createTask,
  updateTask,
  deleteTask,
  setTaskFavorite,
  setTaskCompleted,
} from '../../src/db/repositories/tasks';
import { SyncEngine } from '../../src/sync/engine';
import { emptySnapshot, pushResultSchema } from '../../shared/contracts';
import { ApiError } from '../../src/sync/api';
import { createGoal, setGoalStatus } from '../../src/db/repositories/goals';
import { createProject } from '../../src/db/repositories/projects';
import { setDailyPriority } from '../../src/db/repositories/daily-plans';
import {
  createHabit,
  setHabitCompleted,
} from '../../src/db/repositories/habits';
import {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} from '../../src/db/repositories/calendar-events';
import { captureInboxItem } from '../../src/db/repositories/inbox';
import { createReward, redeemReward } from '../../src/db/repositories/rewards';
import { saveWeeklyReview } from '../../src/db/repositories/weekly-reviews';
import { collections } from '../../shared/contracts';
import { importCalendarEvents } from '../../src/db/repositories/calendar-import';
import { parseIcs } from '../../src/features/calendar/ics/ics-parser';

let f: Awaited<ReturnType<typeof fixture>>;
const databases: OrbitDatabase[] = [];
before(async () => {
  Object.defineProperty(navigator, 'onLine', {
    value: true,
    configurable: true,
  });
  f = await fixture();
});
after(async () => {
  for (const db of databases) await db.delete();
  await f?.close();
});
async function pair() {
  const { account, device, email } = await user(f.app);
  const second = new Device(f.app);
  await second.login(email);
  const a = new OrbitDatabase(`orbit-test-device-${randomUUID()}`, account.id);
  const b = new OrbitDatabase(`orbit-test-device-${randomUUID()}`, account.id);
  databases.push(a, b);
  const first = new SyncEngine(a, account);
  const other = new SyncEngine(b, account);
  first.api = device;
  other.api = second;
  await first.sync();
  await other.sync();
  assert.equal(first.state, 'synced');
  assert.equal(other.state, 'synced');
  return { a, b, first, other, device, second, account };
}
void test('reviewed ICS imports synchronize their complete appointment fields without enabling reminders or overwriting later edits', async () => {
  const { a, b, first, other } = await pair();
  const parsed = await parseIcs(
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:synthetic-synced-ics@example.test\r\nSUMMARY:Synthetic imported meeting\r\nDTSTART:20261202T090000Z\r\nDTEND:20261202T100000Z\r\nLOCATION:Synthetic hall\r\nDESCRIPTION:Join https://meet.google.com/abc-defg-hij\r\nORGANIZER:mailto:organizer@example.test\r\nEND:VEVENT\r\nEND:VCALENDAR',
    'Europe/Rome',
  );
  const entries = parsed.flatMap((item) =>
    item.status === 'ready' ? [{ id: item.id, draft: item.draft }] : [],
  );
  assert.equal(entries.length, 1);
  assert.deepEqual(await importCalendarEvents(a, entries), {
    imported: 1,
    skipped: 0,
  });
  assert.equal(await a.syncOutbox.count(), 1);
  await first.sync();
  await other.sync();
  assert.equal(first.state, 'synced');
  assert.equal(other.state, 'synced');
  assert.deepEqual(
    await b.calendarEvents.toArray(),
    await a.calendarEvents.toArray(),
  );
  const imported = (await b.calendarEvents.toArray())[0]!;
  assert.equal(imported.location, 'Synthetic hall');
  assert.equal(imported.meetingUrl, 'https://meet.google.com/abc-defg-hij');
  assert.equal(imported.contacts?.[0]?.email, 'organizer@example.test');
  assert.deepEqual(imported.reminders, []);
  await updateCalendarEvent(b, imported.id, {
    title: 'Edited on the second device',
    description: 'Preserve this synthetic note',
  });
  await other.sync();
  await first.sync();
  assert.deepEqual(await importCalendarEvents(a, entries), {
    imported: 0,
    skipped: 1,
  });
  assert.equal(
    (await a.calendarEvents.get(imported.id))?.description,
    'Preserve this synthetic note',
  );
  assert.equal(await a.syncOutbox.count(), 0);
});

void test('location edits resolve explicitly; legacy restores and resolutions cannot erase an unseen place', async () => {
  const { a, b, first, other, device, account } = await pair();
  const event = await createCalendarEvent(a, {
    title: 'Synthetic venue conflict',
    location: 'Hall A',
    timeZone: 'UTC',
    startsAt: '2026-12-02T09:00:00.000Z',
    endsAt: '2026-12-02T10:00:00.000Z',
  });
  await first.sync();
  await other.sync();
  await updateCalendarEvent(a, event.id, { location: 'Hall B' });
  await updateCalendarEvent(b, event.id, { location: 'Hall C' });
  await first.sync();
  await other.sync();
  const conflict = (await b.syncConflicts.toArray())[0]!;
  assert.equal(conflict.current[0]?.value?.location, 'Hall B');
  assert.equal(conflict.group.mutations[0]?.after?.location, 'Hall C');
  const legacy = (path: string, body: unknown) =>
    f.app.inject({
      method: 'POST',
      url: '/api/v1/sync/' + path,
      headers: {
        origin: device.origin,
        cookie: device.cookie,
        'x-orbit-csrf': device.csrf,
        'content-type': 'application/json',
      },
      payload: JSON.stringify(body),
    });
  const base = {
    accountId: account.id,
    operationId: randomUUID(),
    timeZone: 'UTC',
  };
  assert.equal(
    (
      await legacy('resolve', {
        ...base,
        conflictId: conflict.id,
        choice: 'device',
        expected: conflict.current,
      })
    ).statusCode,
    426,
  );
  assert.equal(
    (
      await legacy('replace', {
        ...base,
        data: emptySnapshot(),
        expectedCursor: (await a.syncMeta.get('cursor'))!.value,
      })
    ).statusCode,
    426,
  );
  const oldChoice = await device.request('sync/resolve', {
    ...base,
    conflictId: conflict.id,
    choice: 'device',
    expected: conflict.current,
  });
  assert.equal(pushResultSchema.parse(oldChoice).status, 'conflict');
  await other.resolve(conflict, 'device');
  await first.sync();
  assert.equal((await a.calendarEvents.get(event.id))?.location, 'Hall C');
  await updateCalendarEvent(a, event.id, { location: undefined });
  await first.sync();
  await other.sync();
  assert.equal((await b.calendarEvents.get(event.id))?.location, undefined);
});
void test('a lost legacy acknowledgement replays the original request once after upgrade and returns the full location', async () => {
  const { a, first, device, account } = await pair();
  const event = await createCalendarEvent(a, {
    title: 'Synthetic legacy retry',
    location: 'Hall R',
    timeZone: 'UTC',
    startsAt: '2026-12-03T13:00:00.000Z',
    endsAt: '2026-12-03T14:00:00.000Z',
  });
  await first.sync();
  const published = await a.syncVersions.get('calendarEvents/' + event.id);
  assert.ok(published?.value);
  const oldValue = { ...published.value };
  delete oldValue.location;
  const bytes = JSON.stringify({
    accountId: account.id,
    timeZone: 'UTC',
    group: {
      operationId: randomUUID(),
      mutations: [
        {
          collection: 'calendarEvents',
          key: event.id,
          baseRevision: published.revision,
          before: oldValue,
          after: { ...oldValue, title: 'Synthetic renamed retry' },
        },
      ],
    },
  });
  const old = await f.app.inject({
    method: 'POST',
    url: '/api/v1/sync/push',
    headers: {
      origin: device.origin,
      cookie: device.cookie,
      'x-orbit-csrf': device.csrf,
      'content-type': 'application/json',
    },
    payload: bytes,
  });
  assert.equal(old.statusCode, 200);
  const projected = pushResultSchema.parse(old.json());
  assert.equal(projected.status, 'applied');
  assert.equal(projected.change.records[0]?.value?.location, undefined);
  const replay = pushResultSchema.parse(await device.raw('sync/push', bytes));
  assert.equal(replay.status, 'applied');
  assert.equal(replay.change.cursor, projected.change.cursor);
  assert.equal(replay.change.records[0]?.value?.location, 'Hall R');
  await first.sync();
  assert.equal((await a.syncMeta.get('cursor'))?.value, replay.change.cursor);
  assert.equal((await a.calendarEvents.get(event.id))?.location, 'Hall R');
});
void test('account restore refuses a cloud revision changed after the user reviewed the destructive confirmation', async () => {
  const { a, b, first, other } = await pair();
  await createTask(a, { title: 'Synthetic data reviewed before restore' });
  await first.sync();
  await other.sync();
  const reviewedCursor = (await a.syncMeta.get('cursor'))!.value;
  await createTask(b, {
    title: 'Synthetic new work after confirmation opened',
  });
  await other.sync();
  await assert.rejects(
    first.replace(emptySnapshot(), reviewedCursor),
    (error) => error instanceof ApiError && error.code === 'workspace_changed',
  );
  await other.sync();
  assert.equal(await a.tasks.count(), 2);
  assert.equal(await b.tasks.count(), 2);
});
void test('server data limits preserve pending edits and operation identity across offline reopen, then sync after capacity is freed', async () => {
  const previous = f.env.ACCOUNT_MAX_RECORDS;
  f.env.ACCOUNT_MAX_RECORDS = 1;
  try {
    const { a, b, first, other } = await pair();
    const existing = await createTask(a, {
      title: 'Synthetic current account task',
    });
    await first.sync();
    const local = await createTask(b, {
      title: 'Synthetic offline unsent task',
    });
    const original = (await b.syncOutbox.toArray())[0]!;
    await other.sync();
    assert.equal(other.state, 'limited');
    assert.equal((await b.tasks.get(local.id))?.title, local.title);
    assert.equal(await b.syncOutbox.count(), 1);
    const saved = (await b.syncOutbox.toArray())[0]!;
    assert.equal(saved.group.operationId, original.group.operationId);
    assert.ok(saved.request);
    b.close();
    await b.open();
    await other.sync();
    assert.equal(other.state, 'limited');
    assert.equal((await b.syncOutbox.toArray())[0]?.request, saved.request);
    await deleteTask(a, existing.id);
    await first.sync();
    await other.sync();
    assert.equal(other.state, 'synced');
    await first.sync();
    assert.deepEqual(await a.tasks.toArray(), await b.tasks.toArray());
    assert.equal((await a.tasks.toArray())[0]?.title, local.title);
    assert.equal(await b.syncOutbox.count(), 0);
  } finally {
    f.env.ACCOUNT_MAX_RECORDS = previous;
  }
});

void test('reaching the conflict limit still permits resolving existing conflicts and resuming dependent uploads', async () => {
  const previous = f.env.ACCOUNT_MAX_CONFLICTS;
  f.env.ACCOUNT_MAX_CONFLICTS = 1;
  try {
    const { a, b, first, other } = await pair();
    const one = await createTask(a, { title: 'Synthetic first conflict' });
    const two = await createTask(a, { title: 'Synthetic second conflict' });
    await first.sync();
    await other.sync();
    for (const id of [one.id, two.id]) {
      await updateTask(a, id, { title: 'Synthetic server changes' });
      await updateTask(b, id, { title: 'Synthetic offline changes' });
    }
    await first.sync();
    await other.sync();
    assert.equal(other.state, 'limited');
    assert.equal(await b.syncConflicts.count(), 1);
    await other.resolve((await b.syncConflicts.toArray())[0]!, 'device');
    assert.equal(other.state, 'conflicts');
    await other.resolve((await b.syncConflicts.toArray())[0]!, 'synced');
    assert.equal(other.state, 'synced');
    await first.sync();
    assert.deepEqual(await a.tasks.toArray(), await b.tasks.toArray());
    assert.equal(await b.syncOutbox.count(), 0);
  } finally {
    f.env.ACCOUNT_MAX_CONFLICTS = previous;
  }
});

void test('a quota-blocked upload still permits an unrelated same-device deletion to free capacity', async () => {
  const previous = f.env.ACCOUNT_MAX_RECORDS;
  f.env.ACCOUNT_MAX_RECORDS = 1;
  try {
    const { a, b, first, other } = await pair();
    const old = await createTask(a, {
      title: 'Synthetic task occupying capacity',
    });
    await first.sync();
    await other.sync();
    const pending = await createTask(a, {
      title: 'Synthetic preserved replacement',
    });
    await first.sync();
    assert.equal(first.state, 'limited');
    await deleteTask(a, old.id);
    await first.sync(); // skips the blocked create, commits the unrelated deletion.
    assert.equal(await a.syncOutbox.count(), 1);
    await first.sync();
    await other.sync();
    assert.equal(first.state, 'synced');
    assert.deepEqual(await a.tasks.toArray(), await b.tasks.toArray());
    assert.equal((await a.tasks.toArray())[0]?.id, pending.id);
  } finally {
    f.env.ACCOUNT_MAX_RECORDS = previous;
  }
});
void test('appointment extras survive offline conflict resolution, preserve untouched fields and honor deletion tombstones', async () => {
  const { a, b, first, other } = await pair();
  const event = await createCalendarEvent(a, {
    title: 'Synthetic shared meeting',
    startsAt: '2026-11-04T09:00:00.123Z',
    endsAt: '2026-11-04T10:00:00.456Z',
    timeZone: 'Europe/Rome',
    meetingUrl: 'https://example.test/meeting',
    links: [
      { id: randomUUID(), label: 'Agenda', url: 'https://example.test/agenda' },
    ],
    contacts: [{ id: randomUUID(), email: 'synthetic@example.test' }],
    reminders: [{ id: randomUUID(), minutesBefore: 15 }],
  });
  await first.sync();
  await other.sync();
  assert.deepEqual(
    await b.calendarEvents.get(event.id),
    await a.calendarEvents.get(event.id),
  );
  const phoneReminders = [
    { id: randomUUID(), minutesBefore: 30 },
    { id: randomUUID(), minutesBefore: 0 },
  ];
  await updateCalendarEvent(a, event.id, {
    links: [
      {
        id: randomUUID(),
        label: 'Updated agenda',
        url: 'https://example.test/new',
      },
    ],
  });
  await updateCalendarEvent(b, event.id, { reminders: phoneReminders });
  await first.sync();
  await other.sync();
  assert.equal(other.state, 'conflicts');
  const conflict = (await b.syncConflicts.toArray())[0]!;
  assert.deepEqual(
    conflict.group.mutations[0]?.after?.reminders,
    phoneReminders,
  );
  await other.resolve(conflict, 'device');
  await first.sync();
  const merged = await a.calendarEvents.get(event.id);
  assert.equal(merged?.links?.[0]?.label, 'Updated agenda');
  assert.deepEqual(merged?.reminders, phoneReminders);
  assert.deepEqual(merged?.contacts, event.contacts);
  assert.equal(merged?.meetingUrl, event.meetingUrl);
  assert.equal(merged?.startsAt, event.startsAt);
  assert.deepEqual(merged, await b.calendarEvents.get(event.id));
  await updateCalendarEvent(b, event.id, {
    meetingUrl: 'https://example.test/offline',
  });
  await deleteCalendarEvent(a, event.id);
  await first.sync();
  await other.sync();
  assert.equal(other.state, 'conflicts');
  const deletion = (await b.syncConflicts.toArray())[0]!;
  await other.resolve(deletion, 'synced');
  await first.sync();
  assert.equal(await a.calendarEvents.get(event.id), undefined);
  assert.equal(await b.calendarEvents.get(event.id), undefined);
});
void test('unlimited favourites synchronize offline edits and survive scheduling, completion and conflict rebasing', async () => {
  const { a, b, first, other } = await pair();
  const tasks = await Promise.all(
    Array.from({ length: 5 }, (_, index) =>
      createTask(a, { title: `Synthetic shared favourite ${index}` }),
    ),
  );
  await Promise.all(tasks.map((task) => setTaskFavorite(a, task.id, true)));
  await first.sync();
  await other.sync();
  assert.equal(
    (await b.tasks.toArray()).filter((task) => task.favorite).length,
    5,
  );
  const task = tasks[0]!;
  await updateTask(a, task.id, {
    title: 'PC renamed favourite',
    scheduledDate: '2026-10-25',
  });
  await setTaskFavorite(b, task.id, false);
  await first.sync();
  await other.sync();
  assert.equal(other.state, 'conflicts');
  const conflict = (await b.syncConflicts.toArray())[0]!;
  assert.equal(conflict.group.mutations[0]?.after?.favorite, false);
  await other.resolve(conflict, 'device');
  await first.sync();
  assert.deepEqual(await a.tasks.get(task.id), await b.tasks.get(task.id));
  assert.equal((await a.tasks.get(task.id))?.title, 'PC renamed favourite');
  assert.equal((await a.tasks.get(task.id))?.favorite, false);
  await setTaskFavorite(b, task.id, true);
  await setTaskCompleted(b, task.id, true);
  await other.sync();
  await first.sync();
  assert.equal((await a.tasks.get(task.id))?.favorite, true);
  assert.equal((await a.tasks.get(task.id))?.status, 'completed');
});
void test('two independent devices converge, preserve both offline versions and keep unrelated groups moving', async () => {
  const { a, b, first, other } = await pair();
  const task = await createTask(a, { title: 'Shared initial task' });
  await first.sync();
  await other.sync();
  assert.equal((await b.tasks.get(task.id))?.title, task.title);
  await updateTask(a, task.id, { title: 'PC version' });
  await updateTask(b, task.id, { description: 'Phone notes' });
  await first.sync();
  await other.sync();
  assert.equal(other.state, 'conflicts');
  assert.equal(await b.syncConflicts.count(), 1);
  const conflict = (await b.syncConflicts.toArray())[0]!;
  assert.equal(conflict.group.mutations[0]?.after?.description, 'Phone notes');
  assert.equal(conflict.current[0]?.value?.title, 'PC version');
  const unrelated = await createTask(b, {
    title: 'Unrelated independent task',
  });
  await other.sync();
  await first.sync();
  assert.equal((await a.tasks.get(unrelated.id))?.title, unrelated.title);
  await other.resolve(conflict, 'device');
  await first.sync();
  assert.equal((await a.tasks.get(task.id))?.title, 'PC version');
  assert.equal((await a.tasks.get(task.id))?.description, 'Phone notes');
  assert.deepEqual(await a.tasks.get(task.id), await b.tasks.get(task.id));
  assert.equal(await b.syncOutbox.count(), 0);
});
void test('all eleven collections synchronize with relationships, civil dates, timestamps and history intact', async () => {
  const { a, b, first, other } = await pair();
  const goal = await createGoal(a, { title: 'Synthetic synced goal' });
  const project = await createProject(a, {
    title: 'Synthetic synced project',
    goalId: goal.id,
  });
  const task = await createTask(a, {
    title: 'Synthetic synced task',
    projectId: project.id,
    scheduledDate: '2026-10-19',
  });
  await setDailyPriority(a, '2026-10-19', task.id, true);
  await captureInboxItem(a, 'Synthetic synced Inbox');
  const habit = await createHabit(a, {
    title: 'Synthetic synced ritual',
    schedule: { kind: 'daily' },
  });
  await setHabitCompleted(a, habit.id, '2026-10-19', true);
  await createCalendarEvent(a, {
    title: 'Synthetic synced appointment',
    startsAt: '2026-10-19T08:00:00.123Z',
    endsAt: '2026-10-19T09:00:00.456Z',
    timeZone: 'Europe/Rome',
  });
  const reward = await createReward(a, {
    title: 'Synthetic synced reward',
    condition: { kind: 'goal_achieved', sourceId: goal.id },
  });
  await setGoalStatus(a, goal.id, 'completed');
  await redeemReward(a, reward.id, 'once');
  await saveWeeklyReview(a, {
    weekStartDate: '2026-10-19',
    wins: 'Synthetic synced reflection',
  });
  await first.sync();
  assert.equal(
    first.state,
    'synced',
    JSON.stringify(await a.syncConflicts.toArray()),
  );
  await other.sync();
  assert.equal(other.state, 'synced');
  for (const c of collections) {
    assert.equal(await b.table(c).count(), 1, c);
    assert.deepEqual(await a.table(c).toArray(), await b.table(c).toArray(), c);
  }
});
void test('edits committed while a push is in flight survive acknowledgement and are rebased for the next push', async () => {
  const { a, b, first, other, device } = await pair();
  const task = await createTask(a, { title: 'In-flight initial' });
  let sent!: () => void;
  const reached = new Promise<void>((resolve) => {
    sent = resolve;
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const original = device.raw.bind(device);
  let held = false;
  device.raw = async (path, body) => {
    const result = await original(path, body);
    if (path === 'sync/push' && !held) {
      held = true;
      sent();
      await gate;
    }
    return result;
  };
  const syncing = first.sync();
  await reached;
  await updateTask(a, task.id, { title: 'Typed while request was in flight' });
  release();
  await syncing;
  assert.equal(
    (await a.tasks.get(task.id))?.title,
    'Typed while request was in flight',
  );
  assert.equal(await a.syncOutbox.count(), 1);
  await first.sync();
  await other.sync();
  assert.equal(first.state, 'synced');
  assert.equal(other.state, 'synced');
  assert.deepEqual(await b.tasks.get(task.id), await a.tasks.get(task.id));
});
void test('a response lost after SQL commit retries the same operation after closing/reopening IndexedDB', async () => {
  const { a, b, first, other, device } = await pair();
  const task = await createTask(a, { title: 'Interrupted response' });
  const original = device.raw.bind(device);
  let interrupted = false;
  device.raw = async (path, body) => {
    const result = await original(path, body);
    if (path === 'sync/push' && !interrupted) {
      interrupted = true;
      throw new ApiError('server_unavailable', 503);
    }
    return result;
  };
  await first.sync();
  assert.equal(first.state, 'error');
  const pending = (await a.syncOutbox.toArray())[0]!;
  assert.ok(pending.request);
  a.close();
  await a.open();
  await first.sync();
  await other.sync();
  assert.equal(first.state, 'synced');
  assert.equal(await a.syncOutbox.count(), 0);
  assert.equal(await b.tasks.count(), 1);
  assert.equal((await b.tasks.get(task.id))?.title, task.title);
  assert.equal((await a.syncMeta.get('cursor'))?.value, '1');
});
void test('deletions cannot silently resurrect from an offline edit; keep-synced removes the local candidate', async () => {
  const { a, b, first, other } = await pair();
  const task = await createTask(a, { title: 'Delete versus offline edit' });
  await first.sync();
  await other.sync();
  await updateTask(b, task.id, { title: 'Offline candidate' });
  await deleteTask(a, task.id);
  await first.sync();
  await other.sync();
  assert.equal(other.state, 'conflicts');
  assert.equal((await b.tasks.get(task.id))?.title, 'Offline candidate');
  const conflict = (await b.syncConflicts.toArray())[0]!;
  assert.equal(conflict.current[0]?.value, null);
  await other.resolve(conflict, 'synced');
  await first.sync();
  assert.equal(await a.tasks.count(), 0);
  assert.equal(await b.tasks.count(), 0);
  assert.equal(await b.syncOutbox.count(), 0);
});
void test('guest copying is reviewed outside the engine, idempotent, and compares existing cloud identifiers', async () => {
  const { a, b, first, other } = await pair();
  const task = await createTask(a, { title: 'Cloud value' });
  await first.sync();
  await other.sync();
  const data = emptySnapshot();
  data.tasks.push({ ...task, title: 'Guest value' });
  const id = randomUUID();
  await other.importGuest(data, id);
  await other.importGuest(data, id);
  assert.equal(await b.syncOutbox.count(), 1);
  assert.equal(await b.syncConflicts.count(), 1);
  assert.equal((await a.tasks.get(task.id))?.title, 'Cloud value');
  await other.resolve((await b.syncConflicts.toArray())[0]!, 'synced');
  assert.equal((await b.tasks.get(task.id))?.title, 'Cloud value');
});
void test('offline and expired sessions preserve queued changes and isolate another account', async () => {
  const { a, first, account, device } = await pair();
  const task = await createTask(a, { title: 'Offline pending' });
  Object.defineProperty(navigator, 'onLine', {
    value: false,
    configurable: true,
  });
  await first.sync();
  assert.equal(first.state, 'offline');
  assert.equal(await a.syncOutbox.count(), 1);
  Object.defineProperty(navigator, 'onLine', {
    value: true,
    configurable: true,
  });
  await f.pool.execute(
    'UPDATE sessions SET expires_at=DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE user_id=?',
    [account.id],
  );
  await first.sync();
  assert.equal(first.state, 'signIn');
  assert.equal((await a.tasks.get(task.id))?.title, task.title);
  const replacement = await user(f.app);
  device.cookie = replacement.device.cookie;
  await first.sync();
  assert.equal(first.state, 'signIn');
  assert.equal(await a.syncOutbox.count(), 1);
});
void test('conflict resolution survives a lost response and reaches the originating device when resolved elsewhere', async () => {
  const { a, b, first, other, second } = await pair();
  const task = await createTask(a, { title: 'Resolution retry baseline' });
  await first.sync();
  await other.sync();
  await updateTask(a, task.id, { title: 'PC resolved title' });
  await updateTask(b, task.id, { description: 'Phone preserved description' });
  await first.sync();
  await other.sync();
  const conflict = (await b.syncConflicts.toArray())[0]!;
  await first.sync();
  assert.equal(await a.syncConflicts.count(), 1);
  const original = second.raw.bind(second);
  let lost = false;
  second.raw = async (path, body) => {
    const result = await original(path, body);
    if (path === 'sync/resolve' && !lost) {
      lost = true;
      throw new ApiError('server_unavailable', 503);
    }
    return result;
  };
  await assert.rejects(other.resolve(conflict, 'device'));
  assert.ok((await b.syncConflicts.get(conflict.id))?.resolutionRequest);
  await other.resolve(conflict, 'device');
  await first.sync();
  assert.equal(await b.syncOutbox.count(), 0);
  assert.equal(await a.syncConflicts.count(), 0);
  assert.equal(
    (await a.tasks.get(task.id))?.description,
    'Phone preserved description',
  );
  await updateTask(a, task.id, { title: 'Another PC edit' });
  await updateTask(b, task.id, { title: 'Another phone edit' });
  await first.sync();
  await other.sync();
  await first.sync();
  const remote = (await a.syncConflicts.toArray())[0]!;
  await first.resolve(remote, 'synced');
  await other.sync();
  assert.equal(await b.syncOutbox.count(), 0);
  assert.equal(await b.syncConflicts.count(), 0);
  assert.equal((await b.tasks.get(task.id))?.title, 'Another PC edit');
});
