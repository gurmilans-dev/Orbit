import { z } from 'zod';

export const installationSchema = z.strictObject({
  accountId: z.uuid(),
  installationId: z.uuid(),
});
export const subscriptionSchema = installationSchema.extend({
  language: z.enum(['en', 'it']),
  subscription: z.strictObject({
    endpoint: z.url().max(4096),
    expirationTime: z.number().nullable().optional(),
    keys: z.strictObject({
      p256dh: z
        .string()
        .regex(/^[A-Za-z0-9_-]+$/)
        .min(80)
        .max(100),
      auth: z
        .string()
        .regex(/^[A-Za-z0-9_-]+$/)
        .min(20)
        .max(30),
    }),
  }),
});
export const notificationConfigSchema = z.strictObject({
  enabled: z.boolean(),
  publicKey: z.string(),
});
export const pushPayloadSchema = z.strictObject({
  version: z.literal(1),
  accountId: z.uuid(),
  installationId: z.uuid(),
  deliveryId: z.string().min(1).max(200),
  eventId: z.uuid().nullable(),
  expiresAt: z.number().int().positive(),
  language: z.enum(['en', 'it']),
});
export type PushPayload = z.infer<typeof pushPayloadSchema>;
export type PushSubscriptionInput = z.infer<typeof subscriptionSchema>;
export const reminderExpiryMs = 5 * 60_000;
export function reminderDue(startsAt: string, minutesBefore: number): number {
  return Date.parse(startsAt) - minutesBefore * 60_000;
}
