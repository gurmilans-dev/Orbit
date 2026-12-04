import type { PushSender } from '../push-transport';
import type { AccountMailSender } from '../mail';
import mysql from 'mysql2/promise';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { config, type Config } from '../config';
import { createApp } from '../app';
import { createPool } from '../database';
import { migrate } from '../migrate';
import {
  apiPath,
  accountSchema,
  sessionSchema,
  type Account,
} from '../../shared/contracts';
import { ApiClient, ApiError } from '../../src/sync/api';

export async function fixture(
  origin = 'http://127.0.0.1:5173',
  push?: { publicKey: string; privateKey: string; sender?: PushSender },
  mailSender?: AccountMailSender,
  overrides: Partial<Config> = {},
  accountMailPolling = true,
) {
  const name = `orbit_test_${process.pid}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
  const env = {
    ...config(),
    ...(push
      ? { VAPID_PUBLIC_KEY: push.publicKey, VAPID_PRIVATE_KEY: push.privateKey }
      : {}),
    APP_ORIGIN: origin,
    NODE_ENV: 'test' as const,
    MYSQL_DATABASE: name,
    MYSQL_USER: 'root',
    MYSQL_PASSWORD: process.env.TEST_MYSQL_ROOT_PASSWORD ?? 'orbit-local-root',
    ...overrides,
  };
  const admin = await mysql.createConnection({
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
  });
  await admin.query(
    `CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
  );
  const pool = createPool(env);
  let app: FastifyInstance;
  try {
    await migrate(pool);
    app = await createApp(env, pool, push?.sender, mailSender, {
      accountMailPolling,
    });
  } catch (error) {
    // Failed setup must not leave a pool, an admin connection or a disposable database behind.
    try {
      await pool.end();
      await admin.query(`DROP DATABASE \`${name}\``);
    } finally {
      await admin.end();
    }
    throw error;
  }
  return {
    app,
    pool,
    env,
    async close() {
      await app.close();
      if (!/^orbit_test_\d+_[a-f0-9]{12}$/.test(name))
        throw new Error('Unsafe test database');
      await admin.query(`DROP DATABASE \`${name}\``);
      await admin.end();
    },
  };
}
let deviceNumber = 1;
export class Device extends ApiClient {
  readonly address = `127.0.0.${deviceNumber++}`;
  cookie = '';
  constructor(
    readonly app: FastifyInstance,
    readonly origin = 'http://127.0.0.1:5173',
  ) {
    super();
  }
  async response(
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) {
    const result = await this.app.inject({
      method: body === undefined ? 'GET' : 'POST',
      url: apiPath(path),
      remoteAddress: this.address,
      headers: {
        origin: this.origin,
        ...(this.cookie ? { cookie: this.cookie } : {}),
        'x-orbit-csrf': this.csrf,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      ...(body === undefined ? {} : { payload: JSON.stringify(body) }),
    });
    const cookies = result.cookies;
    if (cookies.some((c) => c.name === 'orbit_session'))
      this.cookie = `orbit_session=${cookies.find((c) => c.name === 'orbit_session')?.value ?? ''}`;
    return result;
  }
  override async raw(path: string, body?: string): Promise<unknown> {
    const result = await this.response(
      path,
      body === undefined ? undefined : (JSON.parse(body) as unknown),
    );
    const value: unknown = result.json();
    if (result.statusCode >= 400)
      throw new ApiError(
        z.object({ code: z.string() }).parse(value).code,
        result.statusCode,
      );
    return value;
  }
  async login(email: string, password = 'Synthetic orbit passphrase!') {
    await this.session();
    const result = sessionSchema.parse(
      await this.request('auth/login', { email, password }),
    );
    this.csrf = result.csrf;
    if (!result.account) throw new Error('Login failed');
    return result.account;
  }
}
export async function emailToken(
  email: string,
  kind: 'verify' | 'reset',
  except?: string,
): Promise<string> {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await fetch(
      `http://127.0.0.1:8025/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    );
    const messages = z
      .object({
        messages: z.array(z.object({ ID: z.string(), Subject: z.string() })),
      })
      .parse(await result.json());
    const message = messages.messages.find((m) =>
      m.Subject.toLowerCase().includes(kind === 'verify' ? 'verify' : 'reset'),
    );
    if (!message) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      continue;
    }
    const response = await fetch(
      `http://127.0.0.1:8025/api/v1/message/${message.ID}`,
    );
    const mail = z.object({ Text: z.string() }).parse(await response.json());
    const token = new RegExp(`${kind}=([a-f0-9]{64})`).exec(mail.Text)?.[1];
    if (token && token !== except) return token;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Synthetic test email not delivered');
}
export async function user(
  app: FastifyInstance,
  verified = true,
  origin = 'http://127.0.0.1:5173',
): Promise<{ device: Device; account: Account; email: string }> {
  const email = `orbit-${randomUUID()}@example.test`;
  const device = new Device(app, origin);
  await device.request('auth/register', {
    email,
    password: 'Synthetic orbit passphrase!',
  });
  if (verified)
    await device.request('auth/verify', {
      token: await emailToken(email, 'verify'),
    });
  const account = accountSchema.parse(await device.login(email));
  return { device, account, email };
}
