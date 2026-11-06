import {
  pushPayloadSchema,
  type PushPayload,
} from '../../shared/notifications';
import {
  binding,
  claimReceipt,
  notificationDb,
  type NotificationDatabase,
} from './device-db';
export const notificationText = (language: 'en' | 'it', test = false) =>
  language === 'it'
    ? {
        title: 'Orbit',
        body: test
          ? 'Le notifiche sono attive su questo dispositivo.'
          : 'Hai un promemoria per un appuntamento. Apri Orbit per i dettagli.',
      }
    : {
        title: 'Orbit',
        body: test
          ? 'Notifications are active on this device.'
          : 'You have an appointment reminder. Open Orbit for details.',
      };
export async function receivePush(
  input: unknown,
  show: (
    payload: PushPayload,
    text: { title: string; body: string },
  ) => Promise<void>,
  database: NotificationDatabase = notificationDb,
  now = Date.now(),
): Promise<boolean> {
  const parsed = pushPayloadSchema.safeParse(input);
  if (!parsed.success || parsed.data.expiresAt <= now) return false;
  const payload = parsed.data;
  const current = await binding(database);
  if (
    !current.enabled ||
    current.accountId !== payload.accountId ||
    current.installationId !== payload.installationId
  )
    return false;
  const key = `push:${payload.accountId}:${payload.deliveryId}`;
  if (!(await claimReceipt(key, payload.expiresAt, database))) return false;
  try {
    await show(
      payload,
      notificationText(payload.language, payload.eventId === null),
    );
  } catch (error) {
    await database.receipts.delete(key);
    throw error;
  }
  return true;
}
export async function canOpenNotification(
  input: unknown,
  database = notificationDb,
): Promise<PushPayload | null> {
  const parsed = pushPayloadSchema.safeParse(input);
  if (!parsed.success) return null;
  const current = await binding(database);
  return current.enabled &&
    current.accountId === parsed.data.accountId &&
    current.installationId === parsed.data.installationId
    ? parsed.data
    : null;
}
