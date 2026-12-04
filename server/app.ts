import type { PushSender } from './push-transport';
import { notificationRoutes } from './notifications';
import Fastify, { type FastifyRequest } from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import staticFiles from '@fastify/static';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { config, type Config } from './config';
import { createPool, type DatabasePool } from './database';
import { authService } from './auth';
import { syncRoutes } from './sync';
import { HttpError } from './errors';
import type { AccountMailSender } from './mail';
import { accountRequest } from './account-budgets';
import { z } from 'zod';

export async function createApp(
  env: Config = config(),
  pool: DatabasePool = createPool(env),
  notificationSender?: PushSender,
  mailSender?: AccountMailSender,
  options: { accountMailPolling?: boolean } = {},
) {
  const app = Fastify({
    bodyLimit: 16 * 1024,
    requestTimeout: 30_000,
    logger: false,
    trustProxy: false,
  });
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError)
      return reply.code(400).send({ code: 'invalid_request' });
    if (error instanceof HttpError)
      return (
        error.statusCode === 429 ? reply.header('Retry-After', '60') : reply
      )
        .code(error.statusCode)
        .send({ code: error.code });
    const status =
      typeof error === 'object' &&
      error !== null &&
      'statusCode' in error &&
      typeof error.statusCode === 'number'
        ? error.statusCode
        : 500;
    return reply.code(status).send({
      code:
        status === 429
          ? 'too_many_requests'
          : status === 413
            ? 'payload_too_large'
            : 'server_unavailable',
    });
  });
  await app.register(cookie);
  await app.register(rateLimit, {
    global: true,
    max: 300,
    timeWindow: '1 minute',
  });
  app.addHook('onRoute', (route) => {
    if (route.url.startsWith('/api/v1/sync/'))
      route.bodyLimit = env.SYNC_MAX_REQUEST_BYTES;
  });
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('X-Frame-Options', 'DENY');
    if (env.NODE_ENV === 'production')
      reply.header(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      );
    return payload;
  });
  const auth = authService(pool, env, mailSender);
  auth.routes(app);
  let stopAccountMail: (() => Promise<void>) | undefined;
  app.addHook('onReady', () => {
    if (options.accountMailPolling !== false)
      stopAccountMail = auth.startAccountMail();
    return Promise.resolve();
  });
  let activeBulk = 0;
  const bulkRequests = new WeakSet<FastifyRequest>();
  const releaseBulk = (request: FastifyRequest) => {
    if (bulkRequests.delete(request)) activeBulk--;
  };
  app.addHook('onResponse', (request) => {
    releaseBulk(request);
    return Promise.resolve();
  });
  app.addHook('onRequestAbort', (request) => {
    releaseBulk(request);
    return Promise.resolve();
  });
  app.addHook('onRequest', async (request) => {
    if (request.url.startsWith('/api/v1/sync/') && request.method === 'POST') {
      if (activeBulk >= 4) throw new HttpError(429, 'too_many_requests');
      activeBulk++;
      bulkRequests.add(request);
    }
    if (
      request.url.startsWith('/api/v1/sync/') ||
      (request.url.startsWith('/api/v1/notifications/') &&
        request.url.split('?')[0] !== '/api/v1/notifications/config')
    ) {
      const session = await auth.requireSession(request);
      await accountRequest(
        pool,
        session.user_id,
        env.ACCOUNT_REQUESTS_PER_MINUTE,
      );
    }
  });
  app.addHook('preValidation', async (request) => {
    if (
      !request.url.startsWith('/api/v1/sync/') &&
      !(
        request.url.startsWith('/api/v1/notifications/') &&
        request.url.split('?')[0] !== '/api/v1/notifications/config'
      )
    )
      return;
    const { accountId } = z
      .object({ accountId: z.uuid() })
      .parse(request.method === 'GET' ? request.query : request.body);
    await auth.requireAccount(request, accountId);
  });
  await app.register(
    (legacy, _options, done) => {
      // Includes acknowledgements and conflicts persisted by either protocol.
      legacy.addHook('onRequest', (_request, reply, next) => {
        reply.serializer((payload) =>
          JSON.stringify(payload, (key, value: unknown) =>
            key === 'location' ? undefined : value,
          ),
        );
        next();
      });
      syncRoutes(legacy, pool, auth, env, 1);
      done();
    },
    { prefix: '/api/v1/sync' },
  );
  await app.register(
    (current, _options, done) => {
      syncRoutes(current, pool, auth, env, 2);
      done();
    },
    { prefix: '/api/v1/sync/v2' },
  );
  notificationRoutes(app, pool, auth, env, notificationSender);
  app.get('/api/v1/health', async () => {
    await pool.query('SELECT 1');
    return { ok: true };
  });
  if (env.NODE_ENV === 'production') {
    await app.register(staticFiles, {
      root: fileURLToPath(new URL('../dist', import.meta.url)),
      wildcard: true,
      setHeaders(res, path) {
        if (
          path.endsWith('sw.js') ||
          path.endsWith('index.html') ||
          path.endsWith('manifest.webmanifest')
        )
          res.header('Cache-Control', 'no-cache');
      },
    });
    app.setNotFoundHandler((request, reply) =>
      request.url.startsWith('/api/')
        ? reply.code(404).send({ code: 'not_found' })
        : reply.sendFile('index.html'),
    );
  }
  app.addHook('onClose', async () => {
    await stopAccountMail?.();
    await pool.end();
  });
  return app;
}
