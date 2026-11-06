import nodemailer from 'nodemailer';
import type { Config } from './config';
import { HttpError } from './errors';

export type AccountMailSender = (message: {
  from: string;
  to: string;
  subject: string;
  text: string;
}) => Promise<void>;

export function createAccountMailSender(env: Config): AccountMailSender {
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE === 'true',
    // Never fall back to plaintext when sending account tokens in production.
    requireTLS: env.NODE_ENV === 'production',
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    disableFileAccess: true,
    disableUrlAccess: true,
    ...(env.SMTP_USER
      ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD ?? '' } }
      : {}),
  });
  return async (message) => {
    await transport.sendMail(message);
  };
}

export function emailDeliveryError(error: unknown): HttpError {
  // Never log SMTP responses/messages: they can contain recipients and tokens.
  const code =
    error && typeof error === 'object' && 'code' in error
      ? error.code
      : undefined;
  const safeCode =
    typeof code === 'string' &&
    [
      'EAUTH',
      'ECONNECTION',
      'ETIMEDOUT',
      'ESOCKET',
      'EDNS',
      'EENVELOPE',
      'EMESSAGE',
    ].includes(code)
      ? code
      : 'SMTP_ERROR';
  process.stderr.write(
    `Orbit account email failed (${safeCode}). Check server SMTP configuration.\n`,
  );
  return new HttpError(503, 'email_delivery_failed');
}
