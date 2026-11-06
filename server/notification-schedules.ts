import { createHash, randomUUID } from 'node:crypto';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { calendarEventSchema } from '../shared/domain';
import { reminderDue } from '../shared/notifications';
import { rows } from './database';

/** Called inside the same account-locked transaction as every domain commit. */
export async function reconcileReminders(
  connection: PoolConnection,
  userId: string,
  eventId: string,
  value: unknown,
  now = Date.now(),
): Promise<void> {
  const event = value === null ? null : calendarEventSchema.parse(value);
  const reminders = [...(event?.reminders ?? [])].sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const signature = createHash('sha256')
    .update(JSON.stringify(event ? [event.startsAt, reminders] : null))
    .digest('hex');
  const previous = (
    await rows<RowDataPacket & { signature: string }>(
      connection,
      'SELECT signature FROM notification_event_state WHERE user_id=? AND event_id=? FOR UPDATE',
      [userId, eventId],
    )
  )[0];
  if (previous?.signature === signature) return;
  const generation = randomUUID();
  await connection.execute(
    'INSERT INTO notification_event_state (user_id,event_id,signature,generation) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE signature=VALUES(signature),generation=VALUES(generation)',
    [userId, eventId, signature, generation],
  );
  await connection.execute(
    "UPDATE notification_deliveries d JOIN notification_schedules s ON s.id=d.schedule_id SET d.status='cancelled',d.lease_token=NULL,d.lease_until=NULL WHERE s.user_id=? AND s.event_id=? AND d.status IN ('pending','sending')",
    [userId, eventId],
  );
  await connection.execute(
    'UPDATE notification_schedules SET active=FALSE WHERE user_id=? AND event_id=?',
    [userId, eventId],
  );
  if (!event) return;
  for (const reminder of reminders) {
    const due = reminderDue(event.startsAt, reminder.minutesBefore);
    if (due < now) continue; // Newly created/replaced schedules never replay missed reminders.
    const id = randomUUID();
    await connection.execute(
      'INSERT INTO notification_schedules (id,user_id,event_id,reminder_id,generation,due_at) VALUES (?,?,?,?,?,?)',
      [id, userId, eventId, reminder.id, generation, due],
    );
    await connection.execute(
      'INSERT INTO notification_deliveries (id,schedule_id,installation_id,user_id,next_attempt) SELECT UUID(),?,installation_id,user_id,? FROM notification_subscriptions WHERE user_id=?',
      [id, due, userId],
    );
  }
}
export async function populateInstallation(
  connection: PoolConnection,
  userId: string,
  installationId: string,
  now = Date.now(),
) {
  await connection.execute(
    'INSERT IGNORE INTO notification_deliveries (id,schedule_id,installation_id,user_id,next_attempt) SELECT UUID(),id,?,user_id,due_at FROM notification_schedules WHERE user_id=? AND active=TRUE AND due_at>=?',
    [installationId, userId, now],
  );
  await connection.execute(
    "UPDATE notification_deliveries d JOIN notification_schedules s ON s.id=d.schedule_id SET d.status='pending',d.next_attempt=s.due_at,d.lease_token=NULL,d.lease_until=NULL WHERE d.installation_id=? AND d.user_id=? AND d.status='cancelled' AND s.active=TRUE AND s.due_at>=?",
    [installationId, userId, now],
  );
}
