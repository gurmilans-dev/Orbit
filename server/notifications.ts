import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import {
  installationSchema,
  subscriptionSchema,
  type PushSubscriptionInput,
} from '../shared/notifications';
import { populateInstallation } from './notification-schedules';
import { rows, transaction, type DatabasePool } from './database';
import { digest, type authService } from './auth';
import { HttpError } from './errors';
import {
  pushSender,
  validPushEndpoint,
  type PushSender,
} from './push-transport';
import type { Config } from './config';

export function notificationRoutes(
  app: FastifyInstance,
  pool: DatabasePool,
  auth: ReturnType<typeof authService>,
  env: Config,
  sender: PushSender = pushSender(env),
) {
  const enabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
  app.get('/api/v1/notifications/config', () => ({
    enabled,
    publicKey: enabled ? env.VAPID_PUBLIC_KEY : '',
  }));
  app.post('/api/v1/notifications/subscribe', async (request) => {
    const input = subscriptionSchema.parse(request.body);
    await auth.requireAccount(request, input.accountId);
    if (!enabled) throw new HttpError(503, 'push_not_configured');
    if (!validPushEndpoint(input.subscription.endpoint))
      throw new HttpError(400, 'invalid_push_endpoint');
    await transaction(pool, async (connection) => {
      // Same lock order as domain changes. Switching an installation cancels its old work.
      await connection.execute(
        'SELECT sequence FROM sync_heads WHERE user_id=? FOR UPDATE',
        [input.accountId],
      );
      const previous = (
        await rows<
          RowDataPacket & {
            user_id: string;
            subscription: PushSubscriptionInput['subscription'];
          }
        >(
          connection,
          'SELECT user_id,subscription FROM notification_subscriptions WHERE installation_id=? FOR UPDATE',
          [input.installationId],
        )
      )[0];
      if (previous && previous.user_id !== input.accountId)
        throw new HttpError(403, 'account_changed');
      if (!previous) {
        const [count] = await rows<RowDataPacket & { count: number }>(
          connection,
          'SELECT COUNT(*) AS count FROM notification_subscriptions WHERE user_id=?',
          [input.accountId],
        );
        if (count && count.count >= 10)
          throw new HttpError(409, 'push_device_limit');
      }
      if (
        previous &&
        previous.subscription.endpoint !== input.subscription.endpoint
      )
        await connection.execute(
          "UPDATE notification_deliveries SET status='cancelled',lease_token=NULL WHERE installation_id=? AND status IN ('pending','sending')",
          [input.installationId],
        );
      await connection.execute(
        'INSERT INTO notification_subscriptions (installation_id,user_id,session_hash,subscription,language) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE session_hash=VALUES(session_hash),subscription=VALUES(subscription),language=VALUES(language)',
        [
          input.installationId,
          input.accountId,
          digest(request.cookies.orbit_session ?? ''),
          JSON.stringify(input.subscription),
          input.language,
        ],
      );
      await populateInstallation(
        connection,
        input.accountId,
        input.installationId,
      );
    });
    return { ok: true };
  });
  app.post('/api/v1/notifications/unsubscribe', async (request) => {
    const input = installationSchema.parse(request.body);
    await auth.requireAccount(request, input.accountId);
    await transaction(pool, async (connection) => {
      await connection.execute(
        'DELETE FROM notification_subscriptions WHERE installation_id=? AND user_id=?',
        [input.installationId, input.accountId],
      );
      await connection.execute(
        "UPDATE notification_deliveries SET status='cancelled',lease_token=NULL WHERE installation_id=? AND user_id=? AND status IN ('pending','sending')",
        [input.installationId, input.accountId],
      );
    });
    return { ok: true };
  });
  app.post(
    '/api/v1/notifications/test',
    { config: { rateLimit: { max: 3, timeWindow: '1 minute' } } },
    async (request) => {
      const input = installationSchema.parse(request.body);
      await auth.requireAccount(request, input.accountId);
      if (!enabled) throw new HttpError(503, 'push_not_configured');
      const stored = (
        await rows<
          RowDataPacket & {
            subscription: PushSubscriptionInput['subscription'];
            language: 'en' | 'it';
          }
        >(
          pool,
          'SELECT subscription,language FROM notification_subscriptions WHERE installation_id=? AND user_id=?',
          [input.installationId, input.accountId],
        )
      )[0];
      if (!stored) throw new HttpError(404, 'push_not_enabled');
      let status: number;
      try {
        status = await sender(
          stored.subscription,
          {
            version: 1,
            ...input,
            deliveryId: randomUUID(),
            eventId: null,
            expiresAt: Date.now() + 300_000,
            language: stored.language,
          },
          300,
        );
      } catch {
        // Sender diagnostics contain only allowlisted categories, never subscription secrets.
        throw new HttpError(502, 'push_transport_failed');
      }
      if (status === 404 || status === 410) {
        await transaction(pool, async (connection) => {
          const [deleted] = await connection.execute<ResultSetHeader>(
            "DELETE FROM notification_subscriptions WHERE installation_id=? AND user_id=? AND JSON_UNQUOTE(JSON_EXTRACT(subscription,'$.endpoint'))=?",
            [
              input.installationId,
              input.accountId,
              stored.subscription.endpoint,
            ],
          );
          if (deleted.affectedRows)
            await connection.execute(
              "UPDATE notification_deliveries SET status='cancelled',lease_token=NULL WHERE installation_id=? AND user_id=? AND status IN ('pending','sending')",
              [input.installationId, input.accountId],
            );
        });
        throw new HttpError(409, 'push_subscription_expired');
      }
      if (status === 401 || status === 403)
        throw new HttpError(502, 'push_auth_failed');
      if (status === 429)
        throw new HttpError(503, 'push_provider_rate_limited');
      if (status >= 500) throw new HttpError(503, 'push_service_unavailable');
      if (status < 200 || status >= 300)
        throw new HttpError(502, 'push_delivery_failed');
      return { ok: true };
    },
  );
}
