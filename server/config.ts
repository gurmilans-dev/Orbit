import { z } from 'zod';

export function config() {
  const env = z
    .object({
      NODE_ENV: z
        .enum(['development', 'test', 'production'])
        .default('development'),
      APP_ORIGIN: z
        .url()
        .refine((value) => {
          if (!URL.canParse(value)) return false;
          const url = new URL(value);
          return (
            ['http:', 'https:'].includes(url.protocol) && url.origin === value
          );
        }, 'Use an HTTP(S) origin without credentials, paths or a trailing slash.')
        .default('http://127.0.0.1:5173'),
      HOST: z.string().default('127.0.0.1'),
      PORT: z.coerce.number().int().min(1).max(65535).default(3001),
      MYSQL_HOST: z.string().default('127.0.0.1'),
      MYSQL_PORT: z.coerce.number().int().min(1).max(65535).default(3308),
      MYSQL_DATABASE: z
        .string()
        .regex(/^[a-zA-Z0-9_]+$/)
        .default('orbit'),
      MYSQL_USER: z.string().default('orbit'),
      MYSQL_PASSWORD: z.string().default('orbit-local-only'),
      SMTP_HOST: z.string().default('127.0.0.1'),
      SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
      SMTP_USER: z.string().optional(),
      SMTP_PASSWORD: z.string().optional(),
      SMTP_SECURE: z.enum(['true', 'false']).default('false'),
      VAPID_PUBLIC_KEY: z.string().default(''),
      VAPID_PRIVATE_KEY: z.string().default(''),
      VAPID_SUBJECT: z.string().default('mailto:orbit@example.test'),
      MAIL_FROM: z.string().default('Orbit <no-reply@orbit.local>'),
      ACCOUNT_REQUESTS_PER_MINUTE: z.coerce
        .number()
        .int()
        .min(10)
        .max(10_000)
        .default(180),
      SYNC_MAX_REQUEST_BYTES: z.coerce
        .number()
        .int()
        .min(16_384)
        .max(67_108_864)
        .default(33_554_432),
      SYNC_MAX_MUTATIONS: z.coerce
        .number()
        .int()
        .min(1)
        .max(100_000)
        .default(5_000),
      ACCOUNT_MAX_RECORDS: z.coerce
        .number()
        .int()
        .min(1)
        .max(100_000)
        .default(20_000),
      ACCOUNT_MAX_RECORD_KEYS: z.coerce
        .number()
        .int()
        .min(1)
        .max(200_000)
        .default(50_000),
      ACCOUNT_MAX_DATA_BYTES: z.coerce
        .number()
        .int()
        .min(1024)
        .max(268_435_456)
        .default(33_554_432),
      ACCOUNT_MAX_SYNC_HISTORY_BYTES: z.coerce
        .number()
        .int()
        .min(1024)
        .max(2_147_483_648)
        .default(134_217_728),
      ACCOUNT_MAX_SYNC_HISTORY_ENTRIES: z.coerce
        .number()
        .int()
        .min(1)
        .max(1_000_000)
        .default(100_000),
      ACCOUNT_MAX_CONFLICTS: z.coerce
        .number()
        .int()
        .min(1)
        .max(1000)
        .default(100),
    })
    .parse(process.env);
  if (
    env.NODE_ENV === 'production' &&
    (!env.APP_ORIGIN.startsWith('https://') ||
      !env.MYSQL_PASSWORD.trim() ||
      ['orbit-local-only', 'orbit-local-root'].includes(env.MYSQL_PASSWORD))
  )
    throw new Error(
      'Production requires HTTPS and a private database password',
    );
  return env;
}
export type Config = ReturnType<typeof config>;
