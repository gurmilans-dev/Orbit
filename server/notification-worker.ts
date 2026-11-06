import { randomUUID } from 'node:crypto';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import {
  reminderExpiryMs,
  subscriptionSchema,
  type PushPayload,
} from '../shared/notifications';
import { rows, transaction, type DatabasePool } from './database';
import { calendarEventSchema } from '../shared/domain';
import { reminderDue } from '../shared/notifications';
import type { PushSender } from './push-transport';

type Job = RowDataPacket & {
  id: string;
  user_id: string;
  installation_id: string;
  event_id: string;
  due_at: string;
  attempts: number;
  subscription: unknown;
  language: 'en' | 'it';
};
// InnoDB can choose either concurrent claimant as a deadlock victim. Retrying
// the whole rolled-back claim keeps the lease and attempt counter atomic.
async function retryDeadlock<T>(action: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await action();
    } catch (error) {
      if (
        attempt >= 4 ||
        !(error instanceof Error) ||
        !('code' in error) ||
        error.code !== 'ER_LOCK_DEADLOCK'
      )
        throw error;
    }
  }
}
/** One bounded, recoverable delivery. Transport is injectable; production uses the checked HTTPS sender. */
export async function processReminder(
  pool: DatabasePool,
  sender: PushSender,
  clock: () => number = Date.now,
): Promise<boolean> {
  const now = clock();
  const lease = randomUUID();
  const job = await retryDeadlock(() =>
    transaction(pool, async (connection) => {
      await connection.execute(
        "UPDATE notification_deliveries d JOIN notification_schedules s ON s.id=d.schedule_id SET d.status='expired',d.lease_token=NULL WHERE d.status IN ('pending','sending') AND s.due_at+?<=?",
        [reminderExpiryMs, now],
      );
      const next = (
        await rows<Job>(
          connection,
          `SELECT d.id,d.user_id,d.installation_id,d.attempts,r.event_id,r.due_at,s.subscription,s.language
      FROM notification_deliveries d JOIN notification_schedules r ON r.id=d.schedule_id AND r.active=TRUE
      JOIN notification_event_state e ON e.user_id=r.user_id AND e.event_id=r.event_id AND e.generation=r.generation
      JOIN notification_subscriptions s ON s.installation_id=d.installation_id AND s.user_id=d.user_id
      WHERE r.due_at<=? AND d.next_attempt<=? AND (d.status='pending' OR (d.status='sending' AND d.lease_until<=?))
      ORDER BY r.due_at,d.id LIMIT 1 FOR UPDATE SKIP LOCKED`,
          [now, now, now],
        )
      )[0];
      if (!next) return undefined;
      await connection.execute(
        "UPDATE notification_deliveries SET status='sending',attempts=attempts+1,lease_token=?,lease_until=? WHERE id=?",
        [lease, now + 30_000, next.id],
      );
      return next;
    }),
  );
  if (!job) return false;
  const current = (
    await rows<RowDataPacket & { payload: unknown; reminder_id: string }>(
      pool,
      `SELECT p.payload,r.reminder_id FROM notification_deliveries d
    JOIN notification_schedules r ON r.id=d.schedule_id AND r.active=TRUE
    JOIN notification_event_state e ON e.user_id=r.user_id AND e.event_id=r.event_id AND e.generation=r.generation
    JOIN notification_subscriptions s ON s.installation_id=d.installation_id AND s.user_id=d.user_id
    JOIN domain_records p ON p.user_id=r.user_id AND p.collection='calendarEvents' AND p.record_key=r.event_id AND p.payload IS NOT NULL
    WHERE d.id=? AND d.status='sending' AND d.lease_token=?`,
      [job.id, lease],
    )
  )[0];
  const event = calendarEventSchema.safeParse(current?.payload);
  const valid =
    event.success &&
    event.data.reminders?.some(
      (reminder) =>
        reminder.id === current?.reminder_id &&
        reminderDue(event.data.startsAt, reminder.minutesBefore) ===
          Number(job.due_at),
    );
  if (!valid) {
    await pool.execute(
      "UPDATE notification_deliveries SET status='cancelled',lease_token=NULL,lease_until=NULL WHERE id=? AND lease_token=? AND status='sending'",
      [job.id, lease],
    );
    return true;
  }
  const expires = Number(job.due_at) + reminderExpiryMs;
  if (clock() >= expires) {
    await pool.execute(
      "UPDATE notification_deliveries SET status='expired',lease_token=NULL WHERE id=? AND lease_token=?",
      [job.id, lease],
    );
    return true;
  }
  let status: number | null = null;
  try {
    const input = subscriptionSchema.parse({
      accountId: job.user_id,
      installationId: job.installation_id,
      language: job.language,
      subscription: job.subscription,
    });
    const payload: PushPayload = {
      version: 1,
      accountId: job.user_id,
      installationId: job.installation_id,
      deliveryId: job.id,
      eventId: job.event_id,
      expiresAt: expires,
      language: job.language,
    };
    status = await sender(
      input.subscription,
      payload,
      Math.max(1, Math.ceil((expires - clock()) / 1000)),
    );
  } catch {
    /* Never log subscription endpoints, keys or payloads. */
  }
  const accepted = status !== null && status >= 200 && status < 300;
  const gone = status === 404 || status === 410;
  const transient = status === null || status === 429 || status >= 500;
  const next =
    clock() + Math.min(60_000, 5000 * 2 ** Math.min(job.attempts, 4));
  const retry = transient && next < expires;
  const outcome = accepted
    ? 'accepted'
    : gone
      ? 'gone'
      : retry
        ? 'retry'
        : transient
          ? 'expired'
          : 'failed';
  await retryDeadlock(() =>
    transaction(pool, async (connection) => {
      await connection.execute(
        'INSERT INTO notification_attempts (delivery_id,attempted_at,status_code,outcome) VALUES (?,?,?,?)',
        [job.id, clock(), status, outcome],
      );
      await connection.execute(
        "UPDATE notification_deliveries SET status=?,next_attempt=?,lease_token=NULL,lease_until=NULL,accepted_at=? WHERE id=? AND lease_token=? AND status='sending'",
        [
          accepted
            ? 'sent'
            : retry
              ? 'pending'
              : transient
                ? 'expired'
                : 'failed',
          next,
          accepted ? clock() : null,
          job.id,
          lease,
        ],
      );
      if (gone) {
        const [deleted] = await connection.execute<ResultSetHeader>(
          'DELETE FROM notification_subscriptions WHERE installation_id=? AND user_id=? AND subscription=CAST(? AS JSON)',
          [job.installation_id, job.user_id, JSON.stringify(job.subscription)],
        );
        if (deleted.affectedRows)
          await connection.execute(
            "UPDATE notification_deliveries SET status='cancelled',lease_token=NULL WHERE installation_id=? AND user_id=? AND status IN ('pending','sending')",
            [job.installation_id, job.user_id],
          );
      }
    }),
  );
  return true;
}
