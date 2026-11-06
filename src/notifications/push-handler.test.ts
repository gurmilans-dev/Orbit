import { afterEach, expect, it, vi } from 'vitest';
import {
  NotificationDatabase,
  bindAccount,
  binding,
  claimReceipt,
  disableBinding,
} from './device-db';
import { receivePush, canOpenNotification } from './push-handler';
import { reminderDue } from '../../shared/notifications';
const databases: NotificationDatabase[] = [];
afterEach(async () => {
  for (const db of databases.splice(0)) await db.delete();
});
async function fixture() {
  const db = new NotificationDatabase(
    `orbit-notifications-test-${crypto.randomUUID()}`,
  );
  databases.push(db);
  const accountId = crypto.randomUUID();
  await bindAccount(accountId, db);
  const current = await binding(db);
  await db.meta.put({ ...current, enabled: true });
  return {
    db,
    payload: {
      version: 1 as const,
      accountId,
      installationId: current.installationId,
      deliveryId: crypto.randomUUID(),
      eventId: crypto.randomUUID(),
      expiresAt: Date.now() + 300_000,
      language: 'en' as const,
    },
  };
}
it('deduplicates repeated push delivery across handlers and persists generic privacy-safe content', async () => {
  const { db, payload } = await fixture();
  const show = vi.fn().mockResolvedValue(undefined);
  expect(await receivePush(payload, show, db)).toBe(true);
  expect(await receivePush(payload, show, db)).toBe(false);
  expect(show).toHaveBeenCalledOnce();
  expect(JSON.stringify(show.mock.calls)).not.toContain('Synthetic meeting');
  db.close();
  await db.open();
  expect(await receivePush(payload, show, db)).toBe(false);
});
it('rejects expired, malformed and cross-account messages and blocks old notification clicks after offline logout', async () => {
  const { db, payload } = await fixture();
  const show = vi.fn().mockResolvedValue(undefined);
  expect(
    await receivePush({ ...payload, expiresAt: Date.now() - 1 }, show, db),
  ).toBe(false);
  expect(
    await receivePush({ ...payload, accountId: crypto.randomUUID() }, show, db),
  ).toBe(false);
  expect(
    await receivePush({ ...payload, body: 'private data' }, show, db),
  ).toBe(false);
  expect(await canOpenNotification(payload, db)).toEqual(payload);
  await disableBinding(db);
  expect(await canOpenNotification(payload, db)).toBeNull();
  expect(await receivePush(payload, show, db)).toBe(false);
  expect(await db.revocations.count()).toBe(1);
  await bindAccount(crypto.randomUUID(), db);
  const current = await binding(db);
  expect(current.enabled).toBe(false);
  expect(current.installationId).not.toBe(payload.installationId);
});
it('retries a failed display but prevents simultaneous foreground handlers from duplicating reminders', async () => {
  const { db, payload } = await fixture();
  await expect(
    receivePush(
      payload,
      () => Promise.reject(new Error('Display failure')),
      db,
    ),
  ).rejects.toThrow('Display failure');
  expect(await receivePush(payload, () => Promise.resolve(), db)).toBe(true);
  expect(
    (
      await Promise.all([
        claimReceipt('foreground', 123, db),
        claimReceipt('foreground', 123, db),
      ])
    ).filter(Boolean),
  ).toHaveLength(1);
});
it('uses actual UTC instants for reminder offsets across DST boundaries', () => {
  expect(
    new Date(reminderDue('2026-10-25T01:30:00.000Z', 60)).toISOString(),
  ).toBe('2026-10-25T00:30:00.000Z');
  expect(
    new Date(reminderDue('2026-03-29T01:30:00.000Z', 1440)).toISOString(),
  ).toBe('2026-03-28T01:30:00.000Z');
});
