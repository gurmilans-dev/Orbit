import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { hash, verify, argon2id } from 'argon2';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { RowDataPacket } from 'mysql2/promise';
import {
  credentialsSchema,
  emailSchema,
  resetSchema,
  tokenSchema,
  type Account,
} from '../shared/contracts';
import type { Config } from './config';
import { rows, transaction, type DatabasePool } from './database';
import { HttpError } from './errors';
import {
  enqueueRecovery,
  enqueueVerification,
  recoveryRunner,
} from './recovery';
import { passwordWork } from './password-work';
import {
  createAccountMailSender,
  emailDeliveryError,
  type AccountMailSender,
} from './mail';

export const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const opaque = () => randomBytes(32).toString('hex');
const cookieName = 'orbit_session';
const registrationResponseFloorMs = 250;
type User = RowDataPacket & {
  id: string;
  email: string;
  verified: number;
  password_hash: string;
};
type Session = RowDataPacket & {
  user_id: string;
  email: string;
  verified: number;
  csrf: string;
  token_hash: string;
};
const account = (user: {
  id: string;
  email: string;
  verified: number;
}): Account => ({ id: user.id, email: user.email, verified: !!user.verified });
export function authService(
  pool: DatabasePool,
  env: Config,
  sendMail: AccountMailSender = createAccountMailSender(env),
) {
  const options = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/api/v1',
    maxAge: 30 * 86400,
  };
  const hashPassword = (password: string) =>
    passwordWork(() =>
      hash(password, {
        type: argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      }),
    );
  // A real Argon2 check also runs for unknown emails; never reveal account existence through login cost.
  const dummy = hashPassword(opaque());
  const sessions = new WeakMap<FastifyRequest, Session | undefined>();
  async function getSession(
    request: FastifyRequest,
  ): Promise<Session | undefined> {
    if (sessions.has(request)) return sessions.get(request);
    const token = request.cookies[cookieName];
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
    const session = (
      await rows<Session>(
        pool,
        'SELECT s.*,u.email,u.verified FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=? AND expires_at>UTC_TIMESTAMP(3)',
        [digest(token)],
      )
    )[0];
    sessions.set(request, session);
    return session;
  }
  async function requireSession(request: FastifyRequest, verified = true) {
    const session = await getSession(request);
    if (!session) throw new HttpError(401, 'sign_in_required');
    if (verified && !session.verified)
      throw new HttpError(403, 'verification_required');
    return session;
  }
  async function requireAccount(
    request: FastifyRequest,
    expected: string,
    verified = true,
  ): Promise<Account> {
    const session = await requireSession(request, false);
    if (session.user_id !== expected)
      throw new HttpError(403, 'account_changed');
    if (verified && !session.verified)
      throw new HttpError(403, 'verification_required');
    return {
      id: session.user_id,
      email: session.email,
      verified: !!session.verified,
    };
  }
  async function newSession(reply: FastifyReply, user: User) {
    const token = opaque();
    const csrf = opaque();
    await transaction(pool, async (connection) => {
      const [current] = await rows<RowDataPacket & { password_hash: string }>(
        connection,
        'SELECT password_hash FROM users WHERE id=? FOR UPDATE',
        [user.id],
      );
      // Verification ran before this lock. A reset may have committed while Argon2 was running.
      if (!current || current.password_hash !== user.password_hash)
        throw new HttpError(401, 'invalid_credentials');
      await connection.execute(
        'DELETE FROM notification_subscriptions WHERE user_id=? AND session_hash IN (SELECT token_hash FROM sessions WHERE user_id=? AND expires_at<=UTC_TIMESTAMP(3))',
        [user.id, user.id],
      );
      await connection.execute(
        'DELETE FROM sessions WHERE user_id=? AND expires_at<=UTC_TIMESTAMP(3)',
        [user.id],
      );
      const [count] = await rows<RowDataPacket & { count: number }>(
        connection,
        'SELECT COUNT(*) AS count FROM sessions WHERE user_id=?',
        [user.id],
      );
      if (count && count.count >= 20) throw new HttpError(429, 'session_limit');
      await connection.execute(
        'INSERT INTO sessions (token_hash,user_id,csrf,expires_at) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 30 DAY))',
        [digest(token), user.id, csrf],
      );
    });
    reply.setCookie(cookieName, token, options);
    return { account: account(user), csrf };
  }
  async function emailToken(user: User, purpose: 'verify' | 'reset') {
    const token = opaque();
    const issued = await transaction(pool, async (connection) => {
      if (purpose === 'verify') {
        const [current] = await rows<RowDataPacket & { verified: number }>(
          connection,
          'SELECT verified FROM users WHERE id=? FOR UPDATE',
          [user.id],
        );
        if (!current || current.verified) return false;
        // A queued attempt and a signed-in resend can deliver concurrently.
        // Preserve the most recent prior link until one of the two links is used.
        const [previous] = await rows<RowDataPacket & { token_hash: string }>(
          connection,
          "SELECT token_hash FROM email_tokens WHERE user_id=? AND purpose='verify' AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at DESC,token_hash DESC LIMIT 1",
          [user.id],
        );
        await connection.execute(
          "DELETE FROM email_tokens WHERE user_id=? AND purpose='verify' AND token_hash<>?",
          [user.id, previous?.token_hash ?? ''],
        );
      } else {
        await connection.execute(
          "DELETE FROM email_tokens WHERE user_id=? AND purpose='reset'",
          [user.id],
        );
      }
      await connection.execute(
        'INSERT INTO email_tokens (token_hash,user_id,purpose,expires_at) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? MINUTE))',
        [digest(token), user.id, purpose, purpose === 'verify' ? 1440 : 30],
      );
      return true;
    });
    if (!issued) return;
    const url = `${env.APP_ORIGIN}/#/settings?${purpose}=${token}`;
    try {
      await sendMail({
        from: env.MAIL_FROM,
        to: user.email,
        subject:
          purpose === 'verify'
            ? 'Verify your Orbit email / Verifica la tua email'
            : 'Reset your Orbit password / Reimposta la password',
        text: `Orbit\n${purpose === 'verify' ? 'Verify your email / Verifica la tua email' : 'Reset your password / Reimposta la password'}:\n${url}\n\nIf you did not request this, ignore this email. / Se non hai richiesto questa email, ignorala.`,
      });
    } catch (error) {
      const failure = emailDeliveryError(error);
      if (purpose === 'verify')
        await pool.execute('DELETE FROM email_tokens WHERE token_hash=?', [
          digest(token),
        ]);
      throw failure;
    }
  }
  function routes(app: FastifyInstance) {
    app.addHook('onRequest', async (request, reply) => {
      if (!request.url.startsWith('/api/')) return;
      reply
        .header('Cache-Control', 'no-store')
        .header('X-Content-Type-Options', 'nosniff');
      if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;
      if (
        request.headers.origin !== env.APP_ORIGIN ||
        (request.headers['sec-fetch-site'] &&
          !['same-origin', 'none'].includes(
            String(request.headers['sec-fetch-site']),
          ))
      )
        throw new HttpError(403, 'csrf_failed');
      if (
        !String(request.headers['content-type']).startsWith('application/json')
      )
        throw new HttpError(415, 'json_required');
      const session = await getSession(request);
      // Login/register/recovery are protected by strict Origin + JSON, and by CSRF when a session exists.
      if (session) {
        const supplied = String(request.headers['x-orbit-csrf'] ?? '');
        if (
          !/^[a-f0-9]{64}$/.test(supplied) ||
          !timingSafeEqual(Buffer.from(supplied), Buffer.from(session.csrf))
        )
          throw new HttpError(403, 'csrf_failed');
      }
    });
    app.get('/api/v1/auth/session', async (request) => {
      const session = await getSession(request);
      return session
        ? {
            account: {
              id: session.user_id,
              email: session.email,
              verified: !!session.verified,
            },
            csrf: session.csrf,
          }
        : { account: null, csrf: opaque() };
    });
    const limited = {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    };
    app.post('/api/v1/auth/register', limited, async (request, reply) => {
      const input = credentialsSchema.parse(request.body);
      const started = performance.now();
      const [previous] = await rows<User>(
        pool,
        'SELECT * FROM users WHERE email=?',
        [input.email],
      );
      // Both paths perform one Argon2 operation. SMTP is never part of this response.
      const passwordHash = previous
        ? undefined
        : await hashPassword(input.password);
      const valid =
        previous &&
        (await passwordWork(() =>
          verify(previous.password_hash, input.password),
        ));
      try {
        await transaction(pool, async (connection) => {
          let eligible = false;
          if (passwordHash) {
            const id = randomUUID();
            await connection.execute(
              'INSERT INTO users (id,email,password_hash) VALUES (?,?,?)',
              [id, input.email, passwordHash],
            );
            await connection.execute(
              'INSERT INTO sync_heads (user_id) VALUES (?)',
              [id],
            );
            eligible = true;
          } else if (valid && previous && !previous.verified) {
            const [current] = await rows<User>(
              connection,
              'SELECT * FROM users WHERE id=? FOR UPDATE',
              [previous.id],
            );
            eligible =
              !!current &&
              !current.verified &&
              current.password_hash === previous.password_hash;
          }
          await enqueueVerification(connection, input.email, eligible);
        });
      } catch (error) {
        // Another registration may win after the initial lookup. Its transaction owns delivery.
        const registeredConcurrently =
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 'ER_DUP_ENTRY' &&
          (
            await rows<User>(pool, 'SELECT * FROM users WHERE email=?', [
              input.email,
            ])
          ).length;
        if (!registeredConcurrently) throw error;
      }
      // Pad accepted requests after releasing database and password-work resources.
      // New registrations necessarily do more database writes than existing accounts.
      const remaining =
        registrationResponseFloorMs - (performance.now() - started);
      if (remaining > 0) await delay(Math.ceil(remaining));
      reply.code(202);
      return { ok: true };
    });
    app.post('/api/v1/auth/login', limited, async (request, reply) => {
      const input = credentialsSchema.parse(request.body);
      const user = (
        await rows<User>(pool, 'SELECT * FROM users WHERE email=?', [
          input.email,
        ])
      )[0];
      const passwordHash = user?.password_hash ?? (await dummy);
      const valid = await passwordWork(() =>
        verify(passwordHash, input.password),
      );
      if (!valid || !user) throw new HttpError(401, 'invalid_credentials');
      const previous = request.cookies[cookieName];
      if (previous)
        await pool.execute(
          'DELETE FROM notification_subscriptions WHERE session_hash=?',
          [digest(previous)],
        );
      if (previous)
        await pool.execute('DELETE FROM sessions WHERE token_hash=?', [
          digest(previous),
        ]);
      return newSession(reply, user);
    });
    app.post('/api/v1/auth/logout', async (request, reply) => {
      const token = request.cookies[cookieName];
      if (token)
        await pool.execute(
          'DELETE FROM notification_subscriptions WHERE session_hash=?',
          [digest(token)],
        );
      if (token)
        await pool.execute('DELETE FROM sessions WHERE token_hash=?', [
          digest(token),
        ]);
      reply.clearCookie(cookieName, { ...options, maxAge: 0 });
      return { ok: true };
    });
    app.post('/api/v1/auth/resend', limited, async (request) => {
      const session = await getSession(request);
      if (!session) throw new HttpError(401, 'sign_in_required');
      const user = (
        await rows<User>(pool, 'SELECT * FROM users WHERE id=?', [
          session.user_id,
        ])
      )[0];
      if (user && !user.verified) await emailToken(user, 'verify');
      return { ok: true };
    });
    app.post('/api/v1/auth/forgot', limited, async (request, reply) => {
      const input = emailSchema.parse(request.body);
      await enqueueRecovery(pool, input.email);
      reply.code(202);
      return { ok: true };
    });
    for (const purpose of ['verify', 'reset'] as const) {
      app.post(`/api/v1/auth/${purpose}`, limited, async (request) => {
        const input =
          purpose === 'reset'
            ? resetSchema.parse(request.body)
            : tokenSchema.parse(request.body);
        const passwordHash =
          purpose === 'reset'
            ? await hashPassword(resetSchema.parse(request.body).password)
            : '';
        await transaction(pool, async (connection) => {
          if (purpose === 'verify') {
            const [candidate] = await rows<RowDataPacket & { user_id: string }>(
              connection,
              "SELECT user_id FROM email_tokens WHERE token_hash=? AND purpose='verify' AND expires_at>UTC_TIMESTAMP(3)",
              [digest(input.token)],
            );
            if (!candidate) throw new HttpError(400, 'token_expired');
            // Use the issuer's lock order. Recheck the token after obtaining the user lock.
            await connection.execute(
              'SELECT id FROM users WHERE id=? FOR UPDATE',
              [candidate.user_id],
            );
          }
          const token = (
            await rows<RowDataPacket & { user_id: string }>(
              connection,
              'SELECT user_id FROM email_tokens WHERE token_hash=? AND purpose=? AND expires_at>UTC_TIMESTAMP(3) FOR UPDATE',
              [digest(input.token), purpose],
            )
          )[0];
          if (!token) throw new HttpError(400, 'token_expired');
          if (purpose === 'verify')
            await connection.execute(
              'UPDATE users SET verified=TRUE WHERE id=?',
              [token.user_id],
            );
          else {
            await connection.execute(
              'UPDATE users SET password_hash=? WHERE id=?',
              [passwordHash, token.user_id],
            );
            await connection.execute(
              'DELETE FROM notification_subscriptions WHERE user_id=?',
              [token.user_id],
            );
            await connection.execute('DELETE FROM sessions WHERE user_id=?', [
              token.user_id,
            ]);
          }
          await connection.execute(
            'DELETE FROM email_tokens WHERE user_id=? AND purpose=?',
            [token.user_id, purpose],
          );
        });
        return { ok: true };
      });
    }
  }
  const startAccountMail = () => {
    const runner = (purpose: 'reset' | 'verify') =>
      recoveryRunner(
        pool,
        async (email) => {
          const [user] = await rows<User>(
            pool,
            'SELECT * FROM users WHERE email=?',
            [email],
          );
          if (user) await emailToken(user, purpose);
        },
        purpose === 'reset' ? 'recovery' : 'verification',
      );
    const stopRecovery = runner('reset');
    const stopVerification = runner('verify');
    return async () => {
      await Promise.all([stopRecovery(), stopVerification()]);
    };
  };
  return { routes, requireAccount, requireSession, startAccountMail };
}
